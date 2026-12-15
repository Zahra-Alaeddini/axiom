use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use tauri::Manager;

struct BackendProcess(Mutex<Option<Child>>);

fn start_backend(app: &tauri::App<tauri::Wry>) -> Result<(), String> {
    let handle = app.handle();
    let resource_dir = handle.path().resource_dir().map_err(|e| e.to_string())?;
    // Demo and Full use separate install identities but deliberately share the
    // same per-user data root, so a customer keeps trial projects after upgrade.
    #[cfg(target_os = "windows")]
    let app_data = std::env::var_os("LOCALAPPDATA")
        .map(std::path::PathBuf::from)
        .ok_or_else(|| "Windows LOCALAPPDATA is unavailable".to_string())?
        .join("Axiom");
    #[cfg(not(target_os = "windows"))]
    let app_data = handle.path().app_local_data_dir().map_err(|e| e.to_string())?;
    let data_dir = app_data.join("data");
    let cache_dir = app_data.join("cache");
    std::fs::create_dir_all(&data_dir).map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
    let db_path = data_dir.join("axiom_projects.sqlite3");

    let packaged = resource_dir.join("backend").join(if cfg!(target_os = "windows") { "axiom-backend.exe" } else { "axiom-backend" });
    let mut cmd = if packaged.exists() {
        Command::new(packaged)
    } else {
        // Development fallback. Production builds bundle the PyInstaller backend.
        let root = std::env::current_dir().unwrap_or_default();
        let backend_dir = [root.join("backend"), root.join("../backend")]
            .into_iter().find(|p| p.join("app").join("main.py").exists())
            .ok_or_else(|| "Bundled Axiom engine was not found. Run scripts/build_backend.ps1 first.".to_string())?;
        let python = if cfg!(target_os = "windows") {
            let venv = backend_dir.join(".venv").join("Scripts").join("python.exe");
            if venv.exists() { venv } else { std::path::PathBuf::from("python") }
        } else {
            let venv = backend_dir.join(".venv").join("bin").join("python");
            if venv.exists() { venv } else { std::path::PathBuf::from("python3") }
        };
        let mut c = Command::new(python);
        c.current_dir(backend_dir).args(["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8741"]);
        c
    };

    cmd.env("AXIOM_DATA_DIR", &data_dir)
        .env("AXIOM_CACHE_DIR", &cache_dir)
        .env("AXIOM_DATABASE_PATH", &db_path)
        .env("AXIOM_DEBUG", "false")
        .env("AXIOM_MAX_UPLOAD_SIZE_MB", "8192")
        .stdout(Stdio::null()).stderr(Stdio::null());

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let child = cmd.spawn().map_err(|e| format!("Unable to start the local analysis engine: {e}"))?;
    let state = handle.state::<BackendProcess>();
    *state.0.lock().map_err(|e| e.to_string())? = Some(child);
    Ok(())
}


fn stop_backend(app_handle: &tauri::AppHandle) {
    let state = app_handle.state::<BackendProcess>();

    let mut guard = match state.0.lock() {
        Ok(guard) => guard,
        Err(_) => return,
    };

    if let Some(mut child) = guard.take() {
        let _ = child.kill();
        let _ = child.wait();
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(BackendProcess(Mutex::new(None)))
        .setup(|app| {
            if let Err(error) = start_backend(app) {
                eprintln!("[Axiom] {error}");
            }
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { .. } = event {
                stop_backend(window.app_handle());
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Axiom");
}
