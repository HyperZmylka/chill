use std::collections::{BTreeMap, HashMap, HashSet};
use std::time::{SystemTime, UNIX_EPOCH};

use once_cell::sync::Lazy;
use regex::Regex;
use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};

pub const SERVER_TRAIT_LIMIT: usize = 5;
pub const SERVER_TRAIT_LENGTH: usize = 24;
pub const SERVER_GAME_LIMIT: usize = 5;
pub const SERVER_GAME_LENGTH: usize = 24;
pub const SERVER_DESCRIPTION_LENGTH: usize = 280;
pub const PROFILE_AVATAR_MAX: usize = 260_000;
pub const PROFILE_BANNER_MAX: usize = 720_000;
pub const GAME_ICON_MAX: usize = 120_000;
pub const PROFILE_CONNECTIONS_LIMIT: usize = 5;
pub const PROFILE_WISHLIST_LIMIT: usize = 12;
pub const PROFILE_RECENT_GAMES_LIMIT: usize = 8;

pub const PROFILE_NAMEPLATES: &[&str] = &[
    "none", "aurora", "ember", "frost", "bloom", "midnight", "toxic",
];
pub const PROFILE_DECORATIONS: &[&str] = &[
    "none", "sparkle", "snow", "hearts", "flame", "leaf", "star", "neon",
];
pub const PROFILE_FRAMES: &[&str] = &[
    "none", "aurora", "neon", "frost", "ember", "gold", "bloom", "mono",
];
pub const PROFILE_NAME_STYLES: &[&str] = &[
    "default", "serif", "mono", "cursive", "pixel", "heavy",
];
pub const PROFILE_CONNECTION_PLATFORMS: &[&str] = &[
    "discord", "youtube", "twitch", "steam", "roblox", "xbox", "playstation",
    "spotify", "github", "tiktok", "website", "other",
];

static CONTROL_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"[\u{0000}-\u{001f}\u{007f}]").unwrap());
static DESCRIPTION_CONTROL_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"[\u{0000}-\u{0008}\u{000b}\u{000c}\u{000e}-\u{001f}\u{007f}]").unwrap());
static SPACE_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"\s+").unwrap());
static PROFILE_IMAGE_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"(?i)^data:image/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$").unwrap());
static GAME_ICON_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"(?i)^data:image/png;base64,[a-z0-9+/=]+$").unwrap());
static HANDLE_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"^[a-z0-9_.]{3,32}$").unwrap());
static HEX_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"(?i)^#[0-9a-f]{6}$").unwrap());
static CHANNEL_CLEAN_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"[^\p{L}\p{N}_.-]").unwrap());
static VOICE_ID_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^chill-voice://([a-f0-9]{32})(?:\?d=\d{1,3}(?:\.\d{1,2})?)?$").unwrap());
static ATTACHMENT_ID_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^chill-file://([a-f0-9]{32})\?").unwrap());
static INVITE_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"^[A-Z0-9]{4,12}$").unwrap());
static EMAIL_RE: Lazy<Regex> =
    Lazy::new(|| Regex::new(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$").unwrap());
static USERNAME_RE: Lazy<Regex> = Lazy::new(|| Regex::new(r"^[a-zA-Z0-9_.]{3,20}$").unwrap());
static PROFILE_LINK_RE: Lazy<Regex> = Lazy::new(|| {
    Regex::new(r#"(?i)^https://[^\s<>"'\u{0000}-\u{001f}\u{007f}]{4,200}$"#).unwrap()
});
const GAME_PLATFORMS: &[&str] = &[
    "medal", "steam", "roblox", "epic", "gog", "xbox", "ea", "ubisoft", "battlenet", "riot",
    "minecraft", "itch", "other",
];

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

pub fn take_chars(value: &str, limit: usize) -> String {
    value.chars().take(limit).collect()
}

pub fn js_trim(value: &str) -> String {
    value.trim_matches(|c: char| c.is_whitespace()).to_string()
}

pub fn is_valid_hex(value: &str) -> bool {
    HEX_RE.is_match(value)
}

pub fn safe_hex(value: &Value, fallback: &str) -> String {
    let text = value_to_string(value);
    if HEX_RE.is_match(&text) {
        text.to_lowercase()
    } else {
        fallback.to_string()
    }
}

pub fn value_to_string(value: &Value) -> String {
    match value {
        Value::Null => String::new(),
        Value::Bool(value) => value.to_string(),
        Value::Number(value) => value.to_string(),
        Value::String(value) => value.clone(),
        _ => String::new(),
    }
}

pub fn sanitize_handle(value: &str) -> String {
    let text = value.trim().to_lowercase();
    if HANDLE_RE.is_match(&text) {
        text
    } else {
        String::new()
    }
}

pub fn handle_for_account(id: &str, username: &str, stored: &str) -> String {
    let value = stored.trim().to_lowercase();
    if HANDLE_RE.is_match(&value) {
        return value;
    }
    let base: String = username
        .to_lowercase()
        .chars()
        .filter(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || *c == '_' || *c == '.')
        .take(20)
        .collect();
    let base = if base.is_empty() { "osoba".to_string() } else { base };
    let digits: String = id.chars().filter(|c| c.is_ascii_digit()).collect();
    let suffix: String = if digits.len() >= 5 {
        digits[digits.len() - 5..].to_string()
    } else {
        let now = now_ms().to_string();
        let tail = if now.len() >= 5 { &now[now.len() - 5..] } else { &now };
        format!("{:0>5}", tail)
    };
    take_chars(&format!("{}_{}", base, suffix), 32)
}

fn safe_profile_image(value: &str, max_length: usize) -> String {
    if value.is_empty() || value.chars().count() > max_length || !PROFILE_IMAGE_RE.is_match(value) {
        return String::new();
    }
    value.to_string()
}

fn safe_profile_emoji(value: &str) -> String {
    let text = value.trim();
    if text.is_empty()
        || text.chars().count() > 24
        || text
            .chars()
            .any(|c| (c as u32) < 0x20 || matches!(c, '<' | '>' | '"' | '\'' | '&'))
    {
        return String::new();
    }
    text.to_string()
}

pub fn sanitize_avatar(value: &str) -> String {
    if value.is_empty() {
        return String::new();
    }
    let image = safe_profile_image(value, PROFILE_AVATAR_MAX);
    if !image.is_empty() {
        return image;
    }
    safe_profile_emoji(value)
}

pub fn sanitize_game_icon(value: &str) -> String {
    if value.is_empty() || value.chars().count() > GAME_ICON_MAX || !GAME_ICON_RE.is_match(value) {
        return String::new();
    }
    value.to_string()
}

pub fn sanitize_game_platform(value: &str) -> String {
    let platform = value.to_lowercase();
    if GAME_PLATFORMS.contains(&platform.as_str()) {
        platform
    } else {
        "other".to_string()
    }
}

pub fn default_banner() -> Value {
    json!({ "kind": "preset", "preset": "black" })
}

pub fn sanitize_banner(value: &Value) -> Value {
    let Some(object) = value.as_object() else {
        return default_banner();
    };
    match object.get("kind").and_then(Value::as_str).unwrap_or("") {
        "preset" => {
            let preset = object
                .get("preset")
                .map(value_to_string)
                .unwrap_or_default()
                .trim()
                .to_lowercase();
            let allowed = ["black", "mint", "ocean", "sunset", "forest", "neon"];
            if allowed.contains(&preset.as_str()) {
                json!({ "kind": "preset", "preset": preset })
            } else {
                default_banner()
            }
        }
        "image" => {
            let image = object.get("image").map(value_to_string).unwrap_or_default();
            let image = safe_profile_image(&image, PROFILE_BANNER_MAX);
            if image.is_empty() {
                default_banner()
            } else {
                json!({ "kind": "image", "image": image })
            }
        }
        "custom" => {
            let colors = object
                .get("colors")
                .and_then(Value::as_array)
                .cloned()
                .unwrap_or_default();
            let first = colors.first().map(|v| safe_hex(v, "#07110d")).unwrap_or_else(|| "#07110d".to_string());
            let second = colors.get(1).map(|v| safe_hex(v, "#3ee0a3")).unwrap_or_else(|| "#3ee0a3".to_string());
            let pattern = object
                .get("pattern")
                .map(value_to_string)
                .unwrap_or_else(|| "none".to_string())
                .to_lowercase();
            let allowed = ["none", "dots", "grid", "waves", "stars", "diagonal"];
            let pattern = if allowed.contains(&pattern.as_str()) {
                pattern
            } else {
                "none".to_string()
            };
            let emoji = object
                .get("emoji")
                .map(value_to_string)
                .map(|value| safe_profile_emoji(&value))
                .unwrap_or_default();
            json!({
                "kind": "custom",
                "colors": [first, second],
                "pattern": pattern,
                "emoji": emoji,
            })
        }
        _ => default_banner(),
    }
}

pub fn sanitize_badges(value: &Value, fallback: &[&str]) -> Vec<String> {
    let allowed = ["piwo", "chill", "og", "vip", "dev"];
    let Some(items) = value.as_array() else {
        return fallback.iter().map(|value| value.to_string()).collect();
    };
    let mut seen = HashSet::new();
    let mut result = Vec::new();
    for item in items {
        let text = value_to_string(item).trim().to_lowercase();
        if !allowed.contains(&text.as_str()) || !seen.insert(text.clone()) {
            continue;
        }
        result.push(text);
        if result.len() >= 5 {
            break;
        }
    }
    result
}

pub fn sanitize_profile_style(value: &str, allowed: &[&str]) -> String {
    let text = value.trim().to_lowercase();
    if allowed.contains(&text.as_str()) {
        text
    } else {
        allowed.first().copied().unwrap_or("none").to_string()
    }
}

pub fn sanitize_profile_title(value: &str) -> String {
    let cleaned = CONTROL_RE.replace_all(value, " ");
    take_chars(&SPACE_RE.replace_all(cleaned.trim(), " "), 40)
}

pub fn sanitize_favorite_game(value: &str) -> String {
    sanitize_profile_title(value)
}

pub fn sanitize_connections(value: &Value) -> Vec<ProfileConnection> {
    let Some(items) = value.as_array() else {
        return Vec::new();
    };
    let mut seen = HashSet::new();
    let mut result = Vec::new();
    for item in items {
        let Some(object) = item.as_object() else {
            continue;
        };
        let platform = object
            .get("platform")
            .map(value_to_string)
            .unwrap_or_else(|| "other".to_string())
            .trim()
            .to_lowercase();
        let platform = if PROFILE_CONNECTION_PLATFORMS.contains(&platform.as_str()) {
            platform
        } else {
            "other".to_string()
        };
        let url = object
            .get("url")
            .map(value_to_string)
            .unwrap_or_default()
            .trim()
            .to_string();
        if !PROFILE_LINK_RE.is_match(&url) || !seen.insert(url.to_lowercase()) {
            continue;
        }
        let raw_label = object
            .get("label")
            .map(value_to_string)
            .unwrap_or_default();
        let raw_label = CONTROL_RE.replace_all(&raw_label, " ");
        let raw_label = SPACE_RE.replace_all(&raw_label, " ");
        let mut label = take_chars(raw_label.trim(), 32);
        if label.is_empty() {
            label = platform.clone();
        }
        result.push(ProfileConnection {
            platform,
            label,
            url,
        });
        if result.len() >= PROFILE_CONNECTIONS_LIMIT {
            break;
        }
    }
    result
}

pub fn sanitize_recent_games(value: &Value) -> Vec<RecentGame> {
    let Some(items) = value.as_array() else {
        return Vec::new();
    };
    let mut seen = HashSet::new();
    let mut result = Vec::new();
    for item in items {
        let Some(object) = item.as_object() else {
            continue;
        };
        let title = object.get("title").map(value_to_string).unwrap_or_default();
        let title = sanitize_profile_title(&title);
        if title.is_empty() {
            continue;
        }
        let key = title.to_lowercase();
        if !seen.insert(key) {
            continue;
        }
        let platform = object
            .get("platform")
            .map(value_to_string)
            .unwrap_or_else(|| "other".to_string());
        let color = object
            .get("color")
            .map(|value| safe_hex(value, ""))
            .unwrap_or_default();
        let played_at = object
            .get("playedAt")
            .and_then(Value::as_u64)
            .unwrap_or(0);
        result.push(RecentGame {
            title,
            platform: sanitize_game_platform(&platform),
            color,
            played_at,
        });
        if result.len() >= PROFILE_RECENT_GAMES_LIMIT {
            break;
        }
    }
    result
}

pub fn sanitize_games(value: &Value) -> Vec<Game> {
    let Some(items) = value.as_array() else {
        return Vec::new();
    };
    let mut seen = HashSet::new();
    let mut result = Vec::new();
    for item in items {
        let Some(object) = item.as_object() else { continue };
        let title = object.get("title").map(value_to_string).unwrap_or_default();
        let title = sanitize_profile_title(&title);
        if title.is_empty() {
            continue;
        }
        let key = title.to_lowercase();
        if !seen.insert(key) {
            continue;
        }
        let platform = object
            .get("platform")
            .map(value_to_string)
            .unwrap_or_else(|| "medal".to_string())
            .to_lowercase();
        let platform = if GAME_PLATFORMS.contains(&platform.as_str()) {
            platform
        } else {
            "other".to_string()
        };
        let color = object
            .get("color")
            .map(|value| safe_hex(value, ""))
            .unwrap_or_default();
        result.push(Game {
            title,
            platform,
            color,
        });
        if result.len() >= 12 {
            break;
        }
    }
    result
}

pub fn sanitize_server_banner(value: &Value) -> String {
    const ALLOWED: &[&str] = &[
        "graphite", "rose", "crimson", "ember", "gold", "violet", "azure", "aqua", "lime", "slate",
    ];
    let id = value_to_string(value).trim().to_lowercase();
    if ALLOWED.contains(&id.as_str()) {
        id
    } else {
        "graphite".to_string()
    }
}

pub fn sanitize_server_text_list(value: &Value, limit: usize, max_length: usize) -> Vec<String> {
    let Some(items) = value.as_array() else {
        return Vec::new();
    };
    let mut seen = HashSet::new();
    let mut result = Vec::new();
    for item in items {
        let raw = value_to_string(item);
        let cleaned = CONTROL_RE.replace_all(&raw, " ");
        let cleaned = SPACE_RE.replace_all(&cleaned, " ");
        let text = take_chars(cleaned.trim(), max_length);
        if text.is_empty() {
            continue;
        }
        let key = text.to_lowercase();
        if !seen.insert(key) {
            continue;
        }
        result.push(text);
        if result.len() >= limit {
            break;
        }
    }
    result
}

pub fn sanitize_server_description(value: &str) -> String {
    let normalized = value.replace("\r\n", "\n").replace('\r', "\n");
    let cleaned = DESCRIPTION_CONTROL_RE.replace_all(&normalized, "");
    take_chars(cleaned.trim(), SERVER_DESCRIPTION_LENGTH)
}

pub fn sanitize_channel_name(value: &str) -> String {
    let name = SPACE_RE.replace_all(value.trim(), "-");
    let name = CHANNEL_CLEAN_RE.replace_all(&name, "");
    take_chars(&name, 32)
}

pub fn voice_id_from_text(text: &str) -> Option<String> {
    let captures = VOICE_ID_RE.captures(text.trim())?;
    captures.get(1).map(|value| value.as_str().to_string())
}

pub fn attachment_id_from_text(text: &str) -> Option<String> {
    let first = text.split('\n').next().unwrap_or("").trim();
    let captures = ATTACHMENT_ID_RE.captures(first)?;
    captures.get(1).map(|value| value.as_str().to_string())
}

pub fn user_color_for(name: &str) -> String {
    let mut hash: i32 = 0;
    for unit in name.encode_utf16() {
        hash = hash.wrapping_mul(31).wrapping_add(unit as i32);
    }
    let degrees = ((hash as i64).abs() % 360) as u32;
    format!("hsl({}, 68%, 62%)", degrees)
}

pub fn valid_invite(value: &str) -> bool {
    INVITE_RE.is_match(value)
}

pub fn valid_email(value: &str) -> bool {
    EMAIL_RE.is_match(value)
}

pub fn valid_username(value: &str) -> bool {
    USERNAME_RE.is_match(value)
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Game {
    pub title: String,
    pub platform: String,
    pub color: String,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct ProfileConnection {
    pub platform: String,
    pub label: String,
    pub url: String,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct RecentGame {
    pub title: String,
    pub platform: String,
    pub color: String,
    pub played_at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub email: String,
    pub username: String,
    pub display_name: String,
    pub handle: String,
    pub color: String,
    pub about: String,
    pub avatar: String,
    pub banner: Value,
    pub badges: Vec<String>,
    pub games: Vec<Game>,
    pub nameplate: String,
    pub decoration: String,
    pub frame: String,
    pub name_style: String,
    pub favorite_game: String,
    pub wishlist: Vec<Game>,
    pub connections: Vec<ProfileConnection>,
    pub recent_games: Vec<RecentGame>,
    pub salt: String,
    pub hash: String,
    pub created_at: u64,
}

impl Account {
    pub fn display_name(&self) -> String {
        if self.display_name.trim().is_empty() {
            self.username.clone()
        } else {
            self.display_name.clone()
        }
    }

    pub fn effective_handle(&self) -> String {
        handle_for_account(&self.id, &self.username, &self.handle)
    }

    pub fn public_value(&self) -> Value {
        json!({
            "id": self.id,
            "email": self.email,
            "username": self.username,
            "displayName": self.display_name(),
            "handle": self.effective_handle(),
            "color": if self.color.is_empty() { "#3ee0a3" } else { &self.color },
            "about": self.about,
            "avatar": sanitize_avatar(&self.avatar),
            "banner": sanitize_banner(&self.banner),
            "badges": sanitize_badges(&Value::Array(self.badges.iter().cloned().map(Value::String).collect()), &["piwo"]),
            "games": sanitize_games(&json!(self.games)),
            "nameplate": sanitize_profile_style(&self.nameplate, PROFILE_NAMEPLATES),
            "decoration": sanitize_profile_style(&self.decoration, PROFILE_DECORATIONS),
            "frame": sanitize_profile_style(&self.frame, PROFILE_FRAMES),
            "nameStyle": sanitize_profile_style(&self.name_style, PROFILE_NAME_STYLES),
            "favoriteGame": sanitize_favorite_game(&self.favorite_game),
            "wishlist": sanitize_games(&json!(self.wishlist)),
            "connections": sanitize_connections(&json!(self.connections)),
            "recentGames": sanitize_recent_games(&json!(self.recent_games)),
            "createdAt": self.created_at,
        })
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct SessionRecord {
    pub token: String,
    pub user_id: String,
    pub created_at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct WebSessionRecord {
    pub user_id: String,
    pub created_at: u64,
    pub last_seen: u64,
    pub expires_at: u64,
    pub remember: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct ServerMember {
    pub id: String,
    pub account_id: String,
    pub name: String,
    pub color: String,
    pub owner: bool,
    pub joined_at: u64,
    pub last_seen: u64,
    pub handle: String,
    pub avatar: String,
    pub banner: Value,
    pub badges: Vec<String>,
    pub games: Vec<Game>,
    pub nameplate: String,
    pub decoration: String,
    pub frame: String,
    pub name_style: String,
    pub favorite_game: String,
    pub wishlist: Vec<Game>,
    pub connections: Vec<ProfileConnection>,
    pub recent_games: Vec<RecentGame>,
    pub about: String,
    pub playing: Option<String>,
    pub playing_icon: Option<String>,
    pub playing_platform: Option<String>,
    pub playing_since: Option<u64>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct ChannelCategory {
    pub id: String,
    pub name: String,
    pub created_at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Channel {
    pub id: String,
    pub name: String,
    #[serde(rename = "type")]
    pub channel_type: String,
    pub created_at: u64,
    pub category_id: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct PollOption {
    pub id: String,
    pub text: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Poll {
    pub options: Vec<PollOption>,
    pub votes: BTreeMap<String, Vec<String>>,
    pub multi: bool,
    pub created_at: u64,
    pub closes_at: Option<u64>,
    pub closed_at: Option<u64>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct ReplyPreview {
    pub id: String,
    pub author_id: String,
    pub author_name: String,
    pub author_color: String,
    pub text: String,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Message {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub client_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub channel_id: Option<String>,
    pub author_id: String,
    pub author_name: String,
    pub author_color: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub to: Option<String>,
    pub text: String,
    pub at: u64,
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    pub reactions: BTreeMap<String, Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub edited_at: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reply_to: Option<ReplyPreview>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pinned_at: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub poll: Option<Poll>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Server {
    pub id: String,
    pub owner_id: String,
    pub name: String,
    pub icon: String,
    pub color: String,
    pub tag: String,
    pub invite: String,
    pub owner_key: String,
    pub created_at: u64,
    pub banner: String,
    pub description: String,
    pub traits: Vec<String>,
    pub games: Vec<String>,
    pub channels: Vec<Channel>,
    pub categories: Vec<ChannelCategory>,
    pub members: Vec<ServerMember>,
    pub messages: HashMap<String, Vec<Message>>,
    pub dms: HashMap<String, Vec<Message>>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct JoinedEntry {
    pub user_id: String,
    pub id: String,
    pub address: String,
    pub secure: bool,
    pub invite: String,
    pub name: String,
    pub color: String,
    pub icon: String,
    pub tag: String,
    pub banner: Value,
    pub description: String,
    pub traits: Vec<String>,
    pub games: Vec<String>,
    pub member_id: String,
    pub joined_at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct AccountStore {
    pub users: Vec<Account>,
    pub session: Option<SessionRecord>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct WebSessionStore {
    pub sessions: HashMap<String, WebSessionRecord>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct ServersStore {
    pub hosted: Vec<Server>,
    pub joined: Vec<JoinedEntry>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct ChatStore {
    pub rooms: Value,
    pub dms: HashMap<String, Vec<Message>>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct VoiceStore {
    pub items: HashMap<String, VoiceItem>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default)]
pub struct VoiceItem {
    pub id: String,
    pub scope: String,
    pub owner_id: String,
    pub mime: String,
    pub ext: String,
    pub file: String,
    pub size: u64,
    pub duration: f64,
    pub at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct AttachmentStore {
    pub items: HashMap<String, AttachmentItem>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct AttachmentItem {
    pub id: String,
    pub scope: String,
    pub owner_id: String,
    pub name: String,
    pub mime: String,
    pub ext: String,
    pub file: String,
    pub size: u64,
    pub at: u64,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct FriendshipStore {
    pub entries: HashMap<String, Friendship>,
}

#[derive(Clone, Debug, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
pub struct Friendship {
    pub a: String,
    pub b: String,
    pub status: String,
    pub requested_by: String,
    pub at: u64,
    pub accepted_at: u64,
}

#[derive(Clone, Debug, Default)]
pub struct OnlineUser {
    pub name: String,
    pub color: String,
    pub handle: String,
    pub status: String,
    pub playing: Option<String>,
    pub playing_icon: Option<String>,
    pub playing_platform: Option<String>,
    pub playing_since: Option<u64>,
    pub since: u64,
    pub last_seen: u64,
}

impl OnlineUser {
    pub fn visible_status(&self) -> &str {
        if self.status == "invisible" {
            "offline"
        } else {
            &self.status
        }
    }

    pub fn is_online(&self) -> bool {
        self.status != "invisible"
    }
}

pub fn profile_patch(msg: &Value) -> Map<String, Value> {
    let mut patch = Map::new();
    let Some(object) = msg.as_object() else {
        return patch;
    };
    if let Some(value) = object.get("handle").and_then(Value::as_str) {
        patch.insert("handle".to_string(), Value::String(sanitize_handle(value)));
    }
    if let Some(value) = object.get("avatar").and_then(Value::as_str) {
        patch.insert("avatar".to_string(), Value::String(sanitize_avatar(value)));
    }
    if object.contains_key("banner") {
        patch.insert(
            "banner".to_string(),
            sanitize_banner(object.get("banner").unwrap_or(&Value::Null)),
        );
    }
    if let Some(value) = object.get("badges").filter(|value| value.is_array()) {
        let badges = sanitize_badges(value, &[]);
        patch.insert(
            "badges".to_string(),
            Value::Array(badges.into_iter().map(Value::String).collect()),
        );
    }
    if let Some(value) = object.get("games").filter(|value| value.is_array()) {
        patch.insert("games".to_string(), json!(sanitize_games(value)));
    }
    if let Some(value) = object.get("nameplate").and_then(Value::as_str) {
        patch.insert(
            "nameplate".to_string(),
            Value::String(sanitize_profile_style(value, PROFILE_NAMEPLATES)),
        );
    }
    if let Some(value) = object.get("decoration").and_then(Value::as_str) {
        patch.insert(
            "decoration".to_string(),
            Value::String(sanitize_profile_style(value, PROFILE_DECORATIONS)),
        );
    }
    if let Some(value) = object.get("frame").and_then(Value::as_str) {
        patch.insert(
            "frame".to_string(),
            Value::String(sanitize_profile_style(value, PROFILE_FRAMES)),
        );
    }
    if let Some(value) = object.get("nameStyle").and_then(Value::as_str) {
        patch.insert(
            "nameStyle".to_string(),
            Value::String(sanitize_profile_style(value, PROFILE_NAME_STYLES)),
        );
    }
    if let Some(value) = object.get("favoriteGame").and_then(Value::as_str) {
        patch.insert(
            "favoriteGame".to_string(),
            Value::String(sanitize_favorite_game(value)),
        );
    }
    if let Some(value) = object.get("wishlist").filter(|value| value.is_array()) {
        patch.insert("wishlist".to_string(), json!(sanitize_games(value)));
    }
    if let Some(value) = object.get("connections").filter(|value| value.is_array()) {
        patch.insert(
            "connections".to_string(),
            json!(sanitize_connections(value)),
        );
    }
    if let Some(value) = object.get("about").and_then(Value::as_str) {
        patch.insert(
            "about".to_string(),
            Value::String(take_chars(value.trim(), 160)),
        );
    }
    if let Some(value) = object.get("playing") {
        if value.is_string() || value.is_null() {
            let title = if let Some(text) = value.as_str() {
                take_chars(text.trim(), 40)
            } else {
                String::new()
            };
            patch.insert(
                "playing".to_string(),
                if title.is_empty() {
                    Value::Null
                } else {
                    Value::String(title.clone())
                },
            );
            let since = object
                .get("playingSince")
                .or_else(|| object.get("since"))
                .and_then(Value::as_f64)
                .unwrap_or(0.0);
            patch.insert(
                "playingSince".to_string(),
                if !title.is_empty() && since > 0.0 {
                    json!(since as u64)
                } else {
                    Value::Null
                },
            );
            let icon = object
                .get("playingIcon")
                .and_then(Value::as_str)
                .map(sanitize_game_icon)
                .unwrap_or_default();
            patch.insert(
                "playingIcon".to_string(),
                if title.is_empty() {
                    Value::Null
                } else {
                    Value::String(icon)
                },
            );
            let platform = object
                .get("playingPlatform")
                .and_then(Value::as_str)
                .map(sanitize_game_platform)
                .unwrap_or_else(|| "other".to_string());
            patch.insert(
                "playingPlatform".to_string(),
                if title.is_empty() {
                    Value::Null
                } else {
                    Value::String(platform)
                },
            );
        }
    }
    patch
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn profile_style_falls_back_to_first_allowed_value() {
        assert_eq!(sanitize_profile_style("Aurora", PROFILE_NAMEPLATES), "aurora");
        assert_eq!(sanitize_profile_style("unknown", PROFILE_NAMEPLATES), "none");
        assert_eq!(sanitize_profile_style("unknown", PROFILE_NAME_STYLES), "default");
    }

    #[test]
    fn favorite_game_is_trimmed_and_limited() {
        assert_eq!(sanitize_favorite_game("  Wiedźmin   3  "), "Wiedźmin 3");
        assert_eq!(sanitize_favorite_game("Wiedźmin\u{0007}3"), "Wiedźmin 3");
        let long = "a".repeat(80);
        assert_eq!(sanitize_favorite_game(&long).chars().count(), 40);
    }

    #[test]
    fn game_titles_strip_control_characters() {
        let games = sanitize_games(&json!([
            { "title": "Gra\u{0001} 1", "platform": "steam" },
            { "title": "Gra 1", "platform": "gog" }
        ]));
        assert_eq!(games.len(), 1);
        assert_eq!(games[0].title, "Gra 1");

        let recent = sanitize_recent_games(&json!([
            { "title": "Hades\u{0007}", "platform": "steam", "playedAt": 1 }
        ]));
        assert_eq!(recent.len(), 1);
        assert_eq!(recent[0].title, "Hades");
    }

    #[test]
    fn connections_reject_unsafe_links_dedupe_and_cap() {
        let value = json!([
            { "platform": "discord", "label": "  Mój   Discord ", "url": "https://discord.gg/test" },
            { "platform": "discord", "label": "duplicate", "url": "https://discord.gg/test" },
            { "platform": "steam", "label": "", "url": "http://steamcommunity.com/id/test" },
            { "platform": "steam", "label": "", "url": "https://steamcommunity.com/id/test" },
            { "platform": "unknown", "label": "Strona", "url": "https://example.com/1" },
            { "platform": "twitch", "label": "", "url": "https://twitch.tv/one" },
            { "platform": "youtube", "label": "", "url": "https://youtube.com/@two" },
            { "platform": "github", "label": "", "url": "https://github.com/three" },
            { "platform": "twitch", "label": "", "url": "https://twitch.tv/control\u{0001}char" }
        ]);
        let connections = sanitize_connections(&value);
        assert_eq!(connections.len(), PROFILE_CONNECTIONS_LIMIT);
        assert_eq!(connections[0].label, "Mój Discord");
        assert_eq!(connections[1].label, "steam");
        assert_eq!(connections[2].platform, "other");
        assert!(connections.iter().all(|item| item.url.starts_with("https://")));
    }

    #[test]
    fn recent_games_are_clean_deduped_and_capped() {
        let mut items = Vec::new();
        for index in 0..10 {
            items.push(json!({
                "title": if index == 1 { "hades".to_string() } else { format!("Gra {index}") },
                "platform": if index == 2 { "unknown" } else { "steam" },
                "color": if index == 3 { "red" } else { "#3ee0a3" },
                "playedAt": index
            }));
        }
        items.push(json!({ "title": "HADES", "platform": "steam" }));
        let games = sanitize_recent_games(&Value::Array(items));
        assert_eq!(games.len(), PROFILE_RECENT_GAMES_LIMIT);
        assert_eq!(games[0].title, "Gra 0");
        assert_eq!(games[1].title, "hades");
        assert_eq!(games[2].platform, "other");
        assert_eq!(games[3].color, "");
        assert_eq!(games.iter().filter(|game| game.title.eq_ignore_ascii_case("hades")).count(), 1);
    }
}
