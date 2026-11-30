use std::fs;
use std::path::PathBuf;

pub const DEFAULT_REMOTE_URL: &str = "https://chill-pl.alwaysdata.net";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ConnectionMode {
    Local,
    Online,
}

impl ConnectionMode {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Local => "local",
            Self::Online => "online",
        }
    }

    pub fn parse(value: &str) -> Option<Self> {
        match value.trim().to_ascii_lowercase().as_str() {
            "local" => Some(Self::Local),
            "online" => Some(Self::Online),
            _ => None,
        }
    }
}

pub fn data_dir() -> PathBuf {
    if let Ok(value) = std::env::var("CHILL_DATA_DIR") {
        if !value.trim().is_empty() {
            return PathBuf::from(value);
        }
    }
    if let Ok(appdata) = std::env::var("APPDATA") {
        return PathBuf::from(appdata).join("Chill");
    }
    PathBuf::from("chill-data")
}

pub fn config_path() -> PathBuf {
    data_dir().join("desktop.json")
}

/// Tryb pracy aplikacji. Nowe instalacje trafiają od razu do Chill Online,
/// żeby widzieć te same osoby co w przeglądarce. Instalacje z lokalnymi
/// kontami zostają w trybie lokalnym, dopóki użytkownik sam go nie zmieni.
pub fn current() -> ConnectionMode {
    if let Ok(value) = std::env::var("CHILL_CONNECTION_MODE") {
        if let Some(mode) = ConnectionMode::parse(&value) {
            return mode;
        }
    }
    if std::env::var("CHILL_REMOTE_URL").is_ok() {
        return ConnectionMode::Online;
    }
    if let Some(mode) = read_config(&config_path()) {
        return mode;
    }
    let dir = data_dir();
    if dir.join("accounts.json").is_file() || dir.join("servers.json").is_file() {
        ConnectionMode::Local
    } else {
        ConnectionMode::Online
    }
}

fn read_config(path: &std::path::Path) -> Option<ConnectionMode> {
    let text = fs::read_to_string(path).ok()?;
    let value: serde_json::Value = serde_json::from_str(&text).ok()?;
    ConnectionMode::parse(value.get("mode")?.as_str()?)
}

pub fn save(mode: ConnectionMode) -> Result<(), String> {
    let path = config_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    let value = serde_json::json!({ "mode": mode.as_str() });
    let text = serde_json::to_string_pretty(&value).map_err(|error| error.to_string())?;
    fs::write(&path, text).map_err(|error| error.to_string())
}

pub fn remote_url() -> String {
    let value = std::env::var("CHILL_REMOTE_URL")
        .ok()
        .map(|item| item.trim().to_string())
        .filter(|item| !item.is_empty())
        .unwrap_or_else(|| DEFAULT_REMOTE_URL.to_string());
    match url::Url::parse(&value) {
        Ok(parsed) if parsed.scheme() == "http" || parsed.scheme() == "https" => {
            value.trim_end_matches('/').to_string()
        }
        _ => DEFAULT_REMOTE_URL.to_string(),
    }
}

pub fn remote_invite_url(raw: &str) -> Option<String> {
    remote_invite_url_for(&remote_url(), raw)
}

/// Zamienia link `chill://host:port/KOD` na zaproszenie publicznej strony,
/// bo w trybie online lokalny serwer nie istnieje.
pub fn remote_invite_url_for(base: &str, raw: &str) -> Option<String> {
    let text = raw.trim();
    if text.is_empty() {
        return None;
    }
    let parsed = if text.contains("://") {
        url::Url::parse(text).ok()?
    } else {
        url::Url::parse(&format!("chill://{text}")).ok()?
    };
    let query_code = parsed
        .query_pairs()
        .find(|(key, _)| key == "invite" || key == "code")
        .map(|(_, value)| value.to_string());
    let path_code = parsed
        .path_segments()
        .and_then(|mut segments| segments.next_back())
        .unwrap_or("")
        .to_string();
    let code = query_code
        .unwrap_or(path_code)
        .trim()
        .to_ascii_uppercase();
    if code.len() < 4
        || code.len() > 16
        || !code.chars().all(|character| character.is_ascii_alphanumeric())
    {
        return None;
    }
    Some(format!(
        "{}/?invite={}",
        base.trim_end_matches('/'),
        code
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_connection_modes() {
        assert_eq!(ConnectionMode::parse("local"), Some(ConnectionMode::Local));
        assert_eq!(ConnectionMode::parse(" ONLINE "), Some(ConnectionMode::Online));
        assert_eq!(ConnectionMode::parse("remote"), None);
    }

    #[test]
    fn builds_remote_invite_links() {
        assert_eq!(
            remote_invite_url_for("https://chill.test", "chill://127.0.0.1:47830/AB12CD")
                .as_deref(),
            Some("https://chill.test/?invite=AB12CD")
        );
        assert_eq!(
            remote_invite_url_for("https://chill.test/", "https://chill.test/?invite=xyz9")
                .as_deref(),
            Some("https://chill.test/?invite=XYZ9")
        );
        assert_eq!(
            remote_invite_url_for("https://chill.test", "https://chill.test/AB12CD?tls=1")
                .as_deref(),
            Some("https://chill.test/?invite=AB12CD")
        );
        assert!(remote_invite_url_for("https://chill.test", "https://chill.test/").is_none());
    }
}
