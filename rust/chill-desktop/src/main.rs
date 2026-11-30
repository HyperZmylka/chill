#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod games;
mod mode;
mod server;

use std::sync::atomic::{AtomicBool, Ordering};

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, Manager, WindowEvent};
use tauri_plugin_deep_link::DeepLinkExt;

pub const VERSION: &str = env!("CARGO_PKG_VERSION");
pub static QUITTING: AtomicBool = AtomicBool::new(false);

fn show_main(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

fn deliver_invite(app: &tauri::AppHandle, raw: &str) {
    let Ok(url) = url::Url::parse(raw) else {
        return;
    };
    if url.scheme() != "chill" || url.host_str().unwrap_or("").is_empty() {
        return;
    }
    let target = if mode::current() == mode::ConnectionMode::Online {
        mode::remote_invite_url(raw).unwrap_or_else(|| raw.to_string())
    } else {
        raw.to_string()
    };
    commands::set_pending_invite(&target);
    show_main(app);
    let _ = app.emit("chill://invite", target);
}

fn setup_tray(app: &tauri::App) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Otwórz Chill", true, None::<&str>)?;
    let switch_label = match mode::current() {
        mode::ConnectionMode::Online => "Przełącz na tryb lokalny",
        mode::ConnectionMode::Local => "Połącz z Chill Online",
    };
    let switch = MenuItem::with_id(app, "switch-mode", switch_label, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Zakończ Chill", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &switch, &quit])?;

    let mut builder = TrayIconBuilder::with_id("chill")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .tooltip("Chill")
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => show_main(app),
            "switch-mode" => {
                let target = match mode::current() {
                    mode::ConnectionMode::Online => mode::ConnectionMode::Local,
                    mode::ConnectionMode::Local => mode::ConnectionMode::Online,
                };
                if mode::save(target).is_ok() {
                    app.request_restart();
                }
            }
            "quit" => {
                QUITTING.store(true, Ordering::SeqCst);
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main(tray.app_handle());
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder.build(app)?;
    Ok(())
}

fn main() {
    let mut builder = tauri::Builder::default();
    // Test dymny działa obok zainstalowanej aplikacji, więc może wyłączyć blokadę
    // pojedynczej instancji. W normalnym uruchomieniu zmienna nie jest ustawiana.
    if std::env::var_os("CHILL_DISABLE_SINGLE_INSTANCE").is_none() {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            show_main(app);
        }));
    }
    builder
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            commands::chill_version,
            commands::chill_autostart_get,
            commands::chill_autostart_set,
            commands::chill_open_external,
            commands::chill_open_app,
            commands::chill_close_app,
            commands::chill_set_app_bounds,
            commands::chill_app_status,
            commands::chill_screen_sources,
            commands::chill_notify,
            commands::chill_set_badge,
            commands::chill_update_check,
            commands::chill_update_install,
            commands::chill_activity_ask,
            commands::chill_take_pending_invite,
            commands::chill_connection_mode,
            commands::chill_set_connection_mode,
        ])
        .setup(|app| {
            setup_tray(app)?;
            if let Err(error) = app.deep_link().register_all() {
                eprintln!("[chill] Rejestracja linków chill:// nie powiodła się: {error}");
            }
            let handle = app.handle().clone();
            app.deep_link().on_open_url(move |event| {
                for url in event.urls() {
                    deliver_invite(&handle, url.as_str());
                }
            });
            if let Ok(Some(urls)) = app.deep_link().get_current() {
                for url in urls {
                    deliver_invite(app.handle(), url.as_str());
                }
            }
            if mode::current() == mode::ConnectionMode::Online {
                let url = mode::remote_url();
                if let Err(error) = server::create_window(app.handle(), &url) {
                    eprintln!("[chill] Nie udało się otworzyć okna: {error}");
                }
            } else {
                server::start(app.handle().clone())?;
            }
            games::start(app.handle().clone());
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() != "main" || QUITTING.load(Ordering::SeqCst) {
                    return;
                }
                // Chowając Chill do zasobnika zamykamy też widok aplikacji
                // z zakładki Mini. Sesja logowania zostaje w profilu WebView2,
                // a proces przeglądarki nie zajmuje pamięci w tle.
                api.prevent_close();
                commands::close_all_mini_apps(window.app_handle());
                let _ = window.emit("chill://app-closed", ());
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("Chill desktop failed to start");
}
