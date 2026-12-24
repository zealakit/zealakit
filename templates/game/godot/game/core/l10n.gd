class_name L10n
extends RefCounted

# Minimal localization controller:
# - Canonical lowercase BCP 47 tags (`en-us`, `vi-vn`) for manifests, filenames, and media paths.
# - Incoming OS tags (`vi_VN`, `vi-VN`) normalize via to_bcp47(); TranslationServer receives vi_VN.
# - Missing VO assets return "" cleanly so callers fall back to subtitle-only playback.

const MANIFEST_PATH: String = "res://locales/l10n.json"
const DEFAULT_SETTINGS_PATH: String = "user://settings.cfg"

var default_locale: String = "en-us"
var supported_locales: PackedStringArray = PackedStringArray(["en-us", "vi-vn"])
var fallback_chains: Dictionary = {}
var vo_dir: String = "res://locales/audio"
var subtitle_dir: String = "res://locales/subtitles"

var text_locale: String = "en-us"
var audio_locale: String = "en-us"

var _bcp47_re: RegEx = RegEx.new()

func _init(manifest_path: String = MANIFEST_PATH) -> void:
	_bcp47_re.compile("^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$")
	load_manifest(manifest_path)

static func to_bcp47(locale: String) -> String:
	return locale.strip_edges().replace("_", "-").to_lower()

static func _is_ascii_alpha(value: String) -> bool:
	if value.is_empty():
		return false
	for i in range(value.length()):
		var code: int = value.unicode_at(i)
		var is_upper: bool = code >= 65 and code <= 90
		var is_lower: bool = code >= 97 and code <= 122
		if not is_upper and not is_lower:
			return false
	return true

static func to_godot_locale(locale: String) -> String:
	var normalized: String = to_bcp47(locale)
	var parts: PackedStringArray = normalized.split("-")
	if parts.size() <= 1:
		return normalized
	var formatted: PackedStringArray = PackedStringArray([parts[0]])
	var has_script: bool = false
	for i in range(1, parts.size()):
		var part: String = parts[i]
		if i == 1 and part.length() == 4 and _is_ascii_alpha(part):
			formatted.append(part.substr(0, 1).to_upper() + part.substr(1))
			has_script = true
		elif (i == 1 or (i == 2 and has_script)) and part.length() == 2 and _is_ascii_alpha(part):
			formatted.append(part.to_upper())
		else:
			formatted.append(part)
	return "_".join(formatted)

func is_valid_locale(locale: String) -> bool:
	var normalized: String = to_bcp47(locale)
	return not normalized.is_empty() and _bcp47_re.search(normalized) != null

static func is_safe_rel_path(rel_path: String) -> bool:
	if rel_path.is_empty() or rel_path.begins_with("/") or rel_path.contains("\\") or rel_path.contains(":"):
		return false
	if rel_path.contains(String.chr(0)) or rel_path.contains("\n") or rel_path.contains("\r"):
		return false
	for seg in rel_path.split("/"):
		if seg == "..":
			return false
	return true

static func _to_res_dir(raw_dir: String, fallback_dir: String) -> String:
	var cleaned: String = raw_dir.strip_edges().replace("\\", "/")
	if cleaned.is_empty() or (cleaned.contains(":") and not cleaned.begins_with("res://")):
		return fallback_dir
	if cleaned.begins_with("res://"):
		var suffix: String = cleaned.substr(6)
		if not is_safe_rel_path(suffix):
			return fallback_dir
		return cleaned.trim_suffix("/")
	if not is_safe_rel_path(cleaned):
		return fallback_dir
	if cleaned.begins_with("game/"):
		cleaned = cleaned.substr(5)
	return ("res://" + cleaned).trim_suffix("/")

func load_manifest(manifest_path: String = MANIFEST_PATH) -> bool:
	if not FileAccess.file_exists(manifest_path):
		return false
	var file: FileAccess = FileAccess.open(manifest_path, FileAccess.READ)
	if file == null:
		return false
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	if typeof(parsed) != TYPE_DICTIONARY:
		return false
	var data: Dictionary = parsed
	if data.has("defaultLocale") and typeof(data["defaultLocale"]) == TYPE_STRING:
		var def_tag: String = to_bcp47(data["defaultLocale"])
		if is_valid_locale(def_tag):
			default_locale = def_tag
	if data.has("supportedLocales") and typeof(data["supportedLocales"]) == TYPE_ARRAY:
		var list: PackedStringArray = PackedStringArray()
		for item in data["supportedLocales"]:
			if typeof(item) == TYPE_STRING:
				var tag: String = to_bcp47(item)
				if is_valid_locale(tag) and not list.has(tag):
					list.append(tag)
		if list.size() > 0:
			supported_locales = list
	if data.has("fallbackChains") and typeof(data["fallbackChains"]) == TYPE_DICTIONARY:
		var clean_chains: Dictionary = {}
		for key in data["fallbackChains"].keys():
			if typeof(key) != TYPE_STRING or not is_valid_locale(key):
				continue
			var raw_targets: Variant = data["fallbackChains"][key]
			if typeof(raw_targets) != TYPE_ARRAY:
				continue
			var targets: Array[String] = []
			for target in raw_targets:
				if typeof(target) == TYPE_STRING and is_valid_locale(target):
					targets.append(to_bcp47(target))
			clean_chains[to_bcp47(key)] = targets
		fallback_chains = clean_chains
	if data.has("media") and typeof(data["media"]) == TYPE_DICTIONARY:
		var media: Dictionary = data["media"]
		if media.has("voDir") and typeof(media["voDir"]) == TYPE_STRING:
			vo_dir = _to_res_dir(media["voDir"], vo_dir)
		if media.has("subtitleDir") and typeof(media["subtitleDir"]) == TYPE_STRING:
			subtitle_dir = _to_res_dir(media["subtitleDir"], subtitle_dir)
	text_locale = default_locale
	audio_locale = default_locale
	if not text_locale.is_empty():
		TranslationServer.set_locale(to_godot_locale(text_locale))
	return true

func _visit_fallback(current: String, result: PackedStringArray, visited: Dictionary) -> void:
	if current.is_empty() or not is_valid_locale(current) or visited.has(current):
		return
	visited[current] = true
	result.append(current)
	# Explicit chains are walked depth-first before falling back to parent-strip.
	if fallback_chains.has(current) and typeof(fallback_chains[current]) == TYPE_ARRAY:
		for target in fallback_chains[current]:
			_visit_fallback(to_bcp47(str(target)), result, visited)
	var dash_idx: int = current.rfind("-")
	if dash_idx > 0:
		_visit_fallback(current.substr(0, dash_idx), result, visited)

func build_fallback_chain(locale: String) -> PackedStringArray:
	var result: PackedStringArray = PackedStringArray()
	var visited: Dictionary = {}
	_visit_fallback(to_bcp47(locale), result, visited)
	if not default_locale.is_empty() and not result.has(default_locale):
		result.append(default_locale)
	return result

func set_text_locale(locale: String, persist: bool = true, settings_path: String = DEFAULT_SETTINGS_PATH) -> String:
	var normalized: String = to_bcp47(locale)
	text_locale = normalized if is_valid_locale(normalized) else default_locale
	TranslationServer.set_locale(to_godot_locale(text_locale))
	if persist:
		save_preferences(settings_path)
	return text_locale

func set_audio_locale(locale: String, persist: bool = true, settings_path: String = DEFAULT_SETTINGS_PATH) -> String:
	var normalized: String = to_bcp47(locale)
	audio_locale = normalized if is_valid_locale(normalized) else default_locale
	if persist:
		save_preferences(settings_path)
	return audio_locale

func _resolve_localized_path(base_dir: String, locale: String, relative_path: String, use_resource_loader: bool) -> String:
	if not is_safe_rel_path(relative_path):
		return ""
	var clean_base: String = base_dir.trim_suffix("/")
	for candidate in build_fallback_chain(locale):
		var full_path: String = "%s/%s/%s" % [clean_base, candidate, relative_path]
		if use_resource_loader and ResourceLoader.exists(full_path):
			return full_path
		if not use_resource_loader and FileAccess.file_exists(full_path):
			return full_path
	return ""

func resolve_vo_path(relative_audio_path: String) -> String:
	return _resolve_localized_path(vo_dir, audio_locale, relative_audio_path, true)

func resolve_subtitle_path(relative_sub_path: String) -> String:
	return _resolve_localized_path(subtitle_dir, text_locale, relative_sub_path, false)

func load_preferences(settings_path: String = DEFAULT_SETTINGS_PATH) -> void:
	var cfg: ConfigFile = ConfigFile.new()
	if cfg.load(settings_path) != OK:
		return
	var saved_text: Variant = cfg.get_value("l10n", "text_locale", default_locale)
	var saved_audio: Variant = cfg.get_value("l10n", "audio_locale", default_locale)
	set_text_locale(saved_text if typeof(saved_text) == TYPE_STRING else default_locale, false)
	set_audio_locale(saved_audio if typeof(saved_audio) == TYPE_STRING else default_locale, false)

func save_preferences(settings_path: String = DEFAULT_SETTINGS_PATH) -> int:
	var cfg: ConfigFile = ConfigFile.new()
	if FileAccess.file_exists(settings_path):
		var load_err: Error = cfg.load(settings_path)
		if load_err != OK:
			return load_err
	cfg.set_value("l10n", "text_locale", text_locale)
	cfg.set_value("l10n", "audio_locale", audio_locale)
	return cfg.save(settings_path)
