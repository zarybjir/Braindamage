plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "cz.braindamage.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "cz.braindamage.app"
        minSdk = 26
        targetSdk = 34
        // versionName musí odpovídat APP_V v js/data.js (hlídá tests/run.js)
        versionCode = 17
        versionName = "0.17"
    }

    // Podepisování release buildu: hodnoty z proměnných prostředí (GitHub Actions).
    // Když chybí, vznikne debug APK.
    fun prop(name: String): String? = System.getenv(name) ?: (project.findProperty(name) as String?)
    val ksPath = prop("BD_KEYSTORE")
    if (ksPath != null) {
        signingConfigs {
            create("release") {
                storeFile = file(ksPath)
                storePassword = prop("BD_KEYSTORE_PASSWORD")
                keyAlias = prop("BD_KEY_ALIAS")
                keyPassword = prop("BD_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (ksPath != null) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

// ---------- hra jako assets ----------
// Soubory webové aplikace z kořene repa se při sestavení zkopírují do assets/web/…
// Pozor: nástroj aapt vynechává soubory a složky začínající tečkou a složky začínající "_".
abstract class WebAssets : DefaultTask() {
    @get:Internal
    abstract val srcDir: DirectoryProperty

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    @get:IgnoreEmptyDirectories
    val src: FileCollection
        get() = srcDir.asFileTree.matching { include(*WEB) }

    @get:OutputDirectory
    abstract val outDir: DirectoryProperty

    @get:Inject
    abstract val fs: FileSystemOperations

    @TaskAction
    fun run() {
        fs.sync {
            from(srcDir) { include(*WEB) }
            into(outDir.dir("web"))
        }
    }

    companion object {
        // jen soubory, které patří k aplikaci (ne testy, nástroje, Android obal)
        val WEB = arrayOf("index.html", "manifest.webmanifest", "css/**", "js/**", "icons/**", "dict/*.txt", "lib/**")
    }
}

val webAssets = tasks.register<WebAssets>("webAssets") {
    srcDir.set(rootProject.layout.projectDirectory)
}

androidComponents {
    onVariants { variant ->
        // Zaregistruje výstup úlohy jako generovaný adresář assets; závislost na merge assets vznikne sama.
        variant.sources.assets?.addGeneratedSourceDirectory(webAssets, WebAssets::outDir)
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.core:core:1.12.0")
    // kontrola výsledků přátel na pozadí (FriendsWorker)
    implementation("androidx.work:work-runtime:2.9.1")
}
