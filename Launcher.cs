using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Threading;
using System.Windows.Forms;

namespace C3TutorLauncher
{
    static class Program
    {
        private static Process serverProcess = null;

        // Full path to node.exe — avoids PATH lookup failures in spawned processes
        private const string NODE_EXE = @"C:\Program Files\nodejs\node.exe";

        [STAThread]
        static void Main()
        {
            string appDir = AppDomain.CurrentDomain.BaseDirectory;
            Directory.SetCurrentDirectory(appDir);

            // 1. If server is already alive (e.g. second launch), skip starting it
            bool serverAlreadyRunning = IsServerAlive();

            if (!serverAlreadyRunning)
            {
                string serverDist = Path.Combine(appDir, "server", "dist", "index.js");

                if (!File.Exists(serverDist))
                {
                    MessageBox.Show(
                        "Could not find server\\dist\\index.js\n\nPlease make sure the app is installed correctly.",
                        "C3 Tutor — Missing Files",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                // Determine which node executable to use
                string nodeExe = File.Exists(NODE_EXE) ? NODE_EXE : "node.exe";

                try
                {
                    serverProcess = new Process
                    {
                        StartInfo = new ProcessStartInfo
                        {
                            FileName = nodeExe,
                            Arguments = "\"" + serverDist + "\"",
                            WorkingDirectory = appDir,
                            CreateNoWindow = true,
                            UseShellExecute = false,
                            WindowStyle = ProcessWindowStyle.Hidden,
                            // Pass critical environment variables so dotenv fallback also works
                            RedirectStandardOutput = false,
                            RedirectStandardError = false
                        }
                    };
                    serverProcess.Start();
                }
                catch (Exception ex)
                {
                    MessageBox.Show(
                        "Could not start the C3 Tutor backend server:\n\n" + ex.Message,
                        "C3 Tutor Error",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Error
                    );
                    return;
                }

                // Register cleanup so server shuts down when launcher exits
                AppDomain.CurrentDomain.ProcessExit += (s, e) => CleanupServer();

                // 2. Give Node.js a moment to initialise before starting health checks
                Thread.Sleep(2000);

                // 3. Poll health endpoint — up to 60 × 300ms = 18 seconds total
                bool serverReady = false;
                for (int i = 0; i < 60; i++)
                {
                    if (IsServerAlive())
                    {
                        serverReady = true;
                        break;
                    }
                    // Check if the node process crashed early
                    if (serverProcess.HasExited)
                    {
                        MessageBox.Show(
                            "The C3 Tutor backend server stopped unexpectedly (exit code " + serverProcess.ExitCode + ").\n\nPlease check that Node.js 18+ is installed.",
                            "C3 Tutor — Server Error",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Error
                        );
                        return;
                    }
                    Thread.Sleep(300);
                }

                if (!serverReady)
                {
                    MessageBox.Show(
                        "C3 Tutor backend did not respond within 20 seconds.\n\nThe app will try to open anyway — if it loads correctly you can ignore this message.",
                        "C3 Tutor — Slow Start",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning
                    );
                }
            }

            // 4. Launch dedicated popup app window in Edge / Chrome / Brave
            string browserExe = FindAppBrowser();
            string profileDir  = Path.Combine(appDir, ".c3_desktop_profile");

            if (!string.IsNullOrEmpty(browserExe) && File.Exists(browserExe))
            {
                string appArgs = string.Format(
                    "--user-data-dir=\"{0}\" --app=http://localhost:5000 --window-size=1280,840 --new-window --disable-features=TranslateUI",
                    profileDir
                );

                try
                {
                    Process appWindow = Process.Start(new ProcessStartInfo
                    {
                        FileName        = browserExe,
                        Arguments       = appArgs,
                        UseShellExecute = false
                    });

                    if (appWindow != null && serverProcess != null)
                    {
                        // Keep launcher alive until the user closes the app window
                        appWindow.WaitForExit();
                        CleanupServer();
                    }
                    return;
                }
                catch (Exception ex)
                {
                    MessageBox.Show(
                        "Failed to open the C3 Tutor app window:\n\n" + ex.Message,
                        "C3 Tutor",
                        MessageBoxButtons.OK,
                        MessageBoxIcon.Warning
                    );
                }
            }

            // 5. Last-resort fallback: open in default browser
            Process.Start("http://localhost:5000");
        }

        private static bool IsServerAlive()
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://localhost:5000/api/health");
                req.Timeout = 1000;
                using (HttpWebResponse res = (HttpWebResponse)req.GetResponse())
                {
                    return res.StatusCode == HttpStatusCode.OK;
                }
            }
            catch
            {
                return false;
            }
        }

        private static void CleanupServer()
        {
            try
            {
                if (serverProcess != null && !serverProcess.HasExited)
                {
                    serverProcess.Kill();
                }
            }
            catch { }
        }

        private static string FindAppBrowser()
        {
            string[] candidates = new string[]
            {
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Microsoft\Edge\Application\msedge.exe"),
                @"C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe"
            };

            foreach (string path in candidates)
            {
                if (File.Exists(path))
                {
                    return path;
                }
            }

            return null;
        }
    }
}
