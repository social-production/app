//! How Android's own code calls the native app (ADR 0183). Android starts the app for a job without
//! its window, and Tauri only starts with the window, so the job calls these two functions itself
//! (`org.socialproduction.app.help.HelpEngine`).

#[cfg(target_os = "android")]
mod android {
    use std::panic::AssertUnwindSafe;
    use std::path::{Path, PathBuf};
    use std::sync::Once;

    use jni::objects::{JObject, JString};
    use jni::JNIEnv;

    /// The network code asks Android for its name servers through this. The window sets it too,
    /// later, and the first one stays (`vendor/ndk-context`).
    pub fn enter(env: &mut JNIEnv<'_>, context: &JObject<'_>) {
        static ONCE: Once = Once::new();
        ONCE.call_once(|| {
            let (Ok(vm), Ok(context)) = (env.get_java_vm(), env.new_global_ref(context)) else {
                return;
            };
            // SAFETY: both live until the process ends; the reference is never dropped.
            unsafe {
                ndk_context::initialize_android_context(
                    vm.get_java_vm_pointer().cast(),
                    context.as_obj().as_raw().cast(),
                );
            }
            std::mem::forget(context);
        });
    }

    /// Run `tick` and hand its word back. A panic must not cross into Java: it would close the app.
    pub fn answer<'local>(
        env: &mut JNIEnv<'local>,
        data_dir: &JString<'_>,
        tick: impl FnOnce(&Path) -> &'static str,
    ) -> JString<'local> {
        let dir: Option<PathBuf> = env
            .get_string(data_dir)
            .ok()
            .map(|s| String::from(s).into());
        let word = dir.map_or("failed", |dir| {
            std::panic::catch_unwind(AssertUnwindSafe(|| tick(&dir))).unwrap_or("failed")
        });
        env.new_string(word).unwrap_or_default()
    }

    pub fn quietly(rest: impl FnOnce()) {
        let _ = std::panic::catch_unwind(AssertUnwindSafe(rest));
    }
}

#[cfg(target_os = "android")]
pub use {
    android::{answer, enter, quietly},
    jni,
};

/// Makes the two functions Java calls. `tick(data_dir, limit, free) -> &'static str` looks after
/// helping for a moment, `rest(data_dir)` stops it.
#[macro_export]
macro_rules! open_door {
    ($tick:path, $rest:path) => {
        #[cfg(target_os = "android")]
        mod android_door {
            use $crate::jni::objects::{JClass, JObject, JString};
            use $crate::jni::sys::jlong;
            use $crate::jni::JNIEnv;

            #[no_mangle]
            pub extern "system" fn Java_org_socialproduction_app_help_HelpEngine_tick<'local>(
                mut env: JNIEnv<'local>,
                _class: JClass<'local>,
                context: JObject<'local>,
                data_dir: JString<'local>,
                limit: jlong,
                free: jlong,
            ) -> JString<'local> {
                $crate::enter(&mut env, &context);
                let (limit, free) = (limit.unsigned_abs(), free.unsigned_abs());
                $crate::answer(&mut env, &data_dir, |dir| $tick(dir, limit, free))
            }

            #[no_mangle]
            pub extern "system" fn Java_org_socialproduction_app_help_HelpEngine_rest<'local>(
                mut env: JNIEnv<'local>,
                _class: JClass<'local>,
                data_dir: JString<'local>,
            ) {
                let _ = $crate::answer(&mut env, &data_dir, |dir| {
                    $crate::quietly(|| $rest(dir));
                    ""
                });
            }
        }
    };
}
