using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace C3TutorDesktop
{
    public class MainForm : Form
    {
        private WebView2 webView;
        private Process backendProcess;
        private Label statusLabel;
        private ProgressBar progressBar;
        private Panel loadingPanel;
        private const string AppUrl = "http://localhost:5000";
        private const int BackendPort = 5000;

        public MainForm()
        {
            this.Text = "C3 Tutor — A Tutor for Every Learner";
            this.Width = 1320;
            this.Height = 860;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(248, 250, 252); // Tailwind slate-50

            // Try to load application icon
            string iconPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "assets", "icon.ico");
            if (File.Exists(iconPath))
            {
                try { this.Icon = new Icon(iconPath); } catch { }
            }

            // Create loading splash panel inside the form
            loadingPanel = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(79, 70, 229) // Indigo-600
            };

            Label titleLabel = new Label
            {
                Text = "C3 Tutor",
                Font = new Font("Segoe UI", 28, FontStyle.Bold),
                ForeColor = Color.White,
                AutoSize = true
            };

            Label subtitleLabel = new Label
            {
                Text = "A Tutor for Every Learner • AI-Powered Adaptive Learning",
                Font = new Font("Segoe UI", 12, FontStyle.Regular),
                ForeColor = Color.FromArgb(224, 231, 255),
                AutoSize = true
            };

            statusLabel = new Label
            {
                Text = "Initializing learning workspace...",
                Font = new Font("Segoe UI", 10, FontStyle.Italic),
                ForeColor = Color.FromArgb(199, 210, 254),
                AutoSize = true
            };

            progressBar = new ProgressBar
            {
                Style = ProgressBarStyle.Marquee,
                MarqueeAnimationSpeed = 30,
                Width = 360,
                Height = 6
            };

            // Layout loading controls
            loadingPanel.Controls.Add(titleLabel);
            loadingPanel.Controls.Add(subtitleLabel);
            loadingPanel.Controls.Add(statusLabel);
            loadingPanel.Controls.Add(progressBar);

            loadingPanel.Resize += (s, e) =>
            {
                int cx = loadingPanel.ClientSize.Width / 2;
                int cy = loadingPanel.ClientSize.Height / 2;
                titleLabel.Location = new Point(cx - titleLabel.PreferredWidth / 2, cy - 80);
                subtitleLabel.Location = new Point(cx - subtitleLabel.PreferredWidth / 2, cy - 25);
                progressBar.Location = new Point(cx - progressBar.Width / 2, cy + 25);
                statusLabel.Location = new Point(cx - statusLabel.PreferredWidth / 2, cy + 45);
            };

            this.Controls.Add(loadingPanel);

            // Initialize WebView2 control (hidden while loading)
            webView = new WebView2
            {
                Dock = DockStyle.Fill,
                Visible = false
            };
            this.Controls.Add(webView);

            this.Shown += async (s, e) => await InitializeApplicationAsync();
            this.FormClosing += (s, e) => ShutdownBackend();
        }

        private async Task InitializeApplicationAsync()
        {
            try
            {
                // Step 1: Ensure backend server is running
                UpdateStatus("Checking learning engine backend...");
                bool serverRunning = await CheckServerAliveAsync();

                if (!serverRunning)
                {
                    UpdateStatus("Starting learning engine backend...");
                    StartBackendProcess();

                    // Wait for backend health check
                    bool ready = false;
                    for (int i = 0; i < 40; i++)
                    {
                        await Task.Delay(350);
                        if (await CheckServerAliveAsync())
                        {
                            ready = true;
                            break;
                        }
                    }

                    if (!ready)
                    {
                        UpdateStatus("Backend server taking longer than usual, connecting anyway...");
                    }
                }

                // Step 2: Initialize WebView2 environment
                UpdateStatus("Loading desktop learning environment...");
                string userDataFolder = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                    "C3Tutor",
                    "WebViewProfile"
                );
                Directory.CreateDirectory(userDataFolder);

                var env = await CoreWebView2Environment.CreateAsync(null, userDataFolder);
                await webView.EnsureCoreWebView2Async(env);

                // Configure WebView2 settings for real desktop app feel
                webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
                webView.CoreWebView2.Settings.AreDevToolsEnabled = false;
                webView.CoreWebView2.Settings.IsStatusBarEnabled = false;
                webView.CoreWebView2.Settings.AreDefaultScriptDialogsEnabled = true;

                // Handle external links (open in system default browser, keep internal in app)
                webView.CoreWebView2.NewWindowRequested += (s, e) =>
                {
                    e.Handled = true;
                    try { Process.Start(new ProcessStartInfo(e.Uri) { UseShellExecute = true }); } catch { }
                };

                // Navigate to learning platform
                webView.Source = new Uri(AppUrl);

                webView.NavigationCompleted += (s, e) =>
                {
                    // Smooth reveal of main UI once loaded
                    loadingPanel.Visible = false;
                    webView.Visible = true;
                };

                // Fallback timeout to reveal webView
                var timer = new System.Windows.Forms.Timer { Interval = 4000 };
                timer.Tick += (s, e) =>
                {
                    timer.Stop();
                    loadingPanel.Visible = false;
                    webView.Visible = true;
                };
                timer.Start();
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Error launching C3 Tutor:\n\n" + ex.Message + "\n\n" + ex.StackTrace,
                    "C3 Tutor Desktop Error",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                loadingPanel.Visible = false;
                webView.Visible = true;
            }
        }

        private void UpdateStatus(string status)
        {
            if (statusLabel != null && !statusLabel.IsDisposed)
            {
                statusLabel.Text = status;
                statusLabel.Location = new Point(
                    loadingPanel.ClientSize.Width / 2 - statusLabel.PreferredWidth / 2,
                    loadingPanel.ClientSize.Height / 2 + 45
                );
            }
        }

        private async Task<bool> CheckServerAliveAsync()
        {
            return await Task.Run(() =>
            {
                try
                {
                    var req = (HttpWebRequest)WebRequest.Create("http://localhost:5000/api/health");
                    req.Timeout = 800;
                    using (var res = (HttpWebResponse)req.GetResponse())
                    {
                        return res.StatusCode == HttpStatusCode.OK;
                    }
                }
                catch
                {
                    return false;
                }
            });
        }

        private void StartBackendProcess()
        {
            string appDir = AppDomain.CurrentDomain.BaseDirectory;
            string serverDist = Path.Combine(appDir, "server", "dist", "index.js");

            string nodeExe = @"C:\Program Files\nodejs\node.exe";
            if (!File.Exists(nodeExe)) nodeExe = "node.exe";

            string dataDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
                "C3Tutor"
            );
            Directory.CreateDirectory(dataDir);

            var psi = new ProcessStartInfo
            {
                FileName = nodeExe,
                Arguments = "\"" + serverDist + "\"",
                WorkingDirectory = appDir,
                CreateNoWindow = true,
                UseShellExecute = false,
                WindowStyle = ProcessWindowStyle.Hidden
            };
            psi.EnvironmentVariables["C3_DATA_DIR"] = dataDir;
            psi.EnvironmentVariables["PORT"] = "5000";
            psi.EnvironmentVariables["NODE_ENV"] = "production";

            try
            {
                backendProcess = Process.Start(psi);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Could not start backend server:\n" + ex.Message, "Warning", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private void ShutdownBackend()
        {
            try
            {
                if (backendProcess != null && !backendProcess.HasExited)
                {
                    backendProcess.Kill();
                }
            }
            catch { }
        }

        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new MainForm());
        }
    }
}
