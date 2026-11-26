using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

internal static class Program
{
    private const string AppUrl = "http://127.0.0.1:8765/";
    private const int Port = 8765;
    private static HttpListener listener;
    private static Thread serverThread;
    private static AppWindow appWindow;
    private static NotifyIcon trayIcon;
    private static Mutex singleInstance;

    [STAThread]
    private static void Main()
    {
        bool created;
        singleInstance = new Mutex(true, "LocalMairieGestionCourriers", out created);
        if (!created)
        {
            MessageBox.Show("Gestion des courriers est déjà ouvert sur cet ordinateur.", "Gestion des courriers", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return;
        }

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);

        if (!IsPortAvailable())
        {
            MessageBox.Show("Le port local 8765 est déjà utilisé. Fermez l’application ou le service qui occupe ce port, puis relancez Gestion des courriers.", "Démarrage impossible", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        listener = new HttpListener();
        listener.Prefixes.Add(AppUrl);
        try
        {
            listener.Start();
        }
        catch (Exception error)
        {
            MessageBox.Show("Impossible de démarrer le serveur local : " + error.Message, "Démarrage impossible", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }

        serverThread = new Thread(ServeRequests);
        serverThread.IsBackground = true;
        serverThread.Start();

        trayIcon = new NotifyIcon();
        trayIcon.Icon = SystemIcons.Application;
        trayIcon.Text = "Gestion des courriers";
        trayIcon.DoubleClick += delegate { ShowWindow(); };

        appWindow = new AppWindow();
        Application.Run(appWindow);
        Shutdown();
    }

    private static bool IsPortAvailable()
    {
        TcpClient client = new TcpClient();
        try
        {
            client.Connect("127.0.0.1", Port);
            return false;
        }
        catch (SocketException)
        {
            return true;
        }
        finally
        {
            client.Close();
        }
    }

    private static void ServeRequests()
    {
        while (listener != null && listener.IsListening)
        {
            HttpListenerContext context;
            try
            {
                context = listener.GetContext();
            }
            catch (HttpListenerException)
            {
                break;
            }
            catch (ObjectDisposedException)
            {
                break;
            }

            try
            {
                HandleRequest(context);
            }
            catch (Exception error)
            {
                TrySend(context, 500, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Erreur locale : " + error.Message));
            }
        }
    }

    private static void HandleRequest(HttpListenerContext context)
    {
        if (!string.Equals(context.Request.HttpMethod, "GET", StringComparison.OrdinalIgnoreCase))
        {
            TrySend(context, 405, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Méthode non autorisée"));
            return;
        }

        string path = Uri.UnescapeDataString(context.Request.Url.AbsolutePath);
        if (path == "/" || path == "") path = "/index.html";
        string resource = path.TrimStart('/');
        if (resource == "favicon.ico") resource = "icon.svg";
        if (!IsAllowedResource(resource))
        {
            TrySend(context, 404, "text/plain; charset=utf-8", Encoding.UTF8.GetBytes("Ressource introuvable"));
            return;
        }

        byte[] content = ReadResource(resource);
        string contentType = GetContentType(resource);
        context.Response.StatusCode = 200;
        context.Response.ContentType = contentType;
        context.Response.ContentLength64 = content.Length;
        context.Response.Headers["Cache-Control"] = "no-cache";
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        context.Response.Headers["Content-Security-Policy"] = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-src blob: data:; worker-src 'self'";
        context.Response.OutputStream.Write(content, 0, content.Length);
        context.Response.Close();
    }

    private static bool IsAllowedResource(string resource)
    {
        switch (resource)
        {
            case "index.html":
            case "styles.css":
            case "cloud.js":
            case "app.js":
            case "manifest.webmanifest":
            case "sw.js":
            case "icon.svg":
                return true;
            default:
                return false;
        }
    }

    private static string GetContentType(string resource)
    {
        switch (Path.GetExtension(resource).ToLowerInvariant())
        {
            case ".html": return "text/html; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".js": return "application/javascript; charset=utf-8";
            case ".json":
            case ".webmanifest": return "application/manifest+json; charset=utf-8";
            case ".svg": return "image/svg+xml";
            default: return "application/octet-stream";
        }
    }

    private static byte[] ReadResource(string name)
    {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        {
            if (stream == null) throw new FileNotFoundException("Ressource embarquée introuvable : " + name);
            using (MemoryStream memory = new MemoryStream())
            {
                stream.CopyTo(memory);
                return memory.ToArray();
            }
        }
    }

    private static void TrySend(HttpListenerContext context, int status, string contentType, byte[] content)
    {
        try
        {
            context.Response.StatusCode = status;
            context.Response.ContentType = contentType;
            context.Response.ContentLength64 = content.Length;
            context.Response.OutputStream.Write(content, 0, content.Length);
            context.Response.Close();
        }
        catch (Exception)
        {
        }
    }

    internal static void OpenBrowser()
    {
        try
        {
            Process.Start(new ProcessStartInfo(AppUrl) { UseShellExecute = true });
        }
        catch (Exception error)
        {
            MessageBox.Show("Impossible d’ouvrir le navigateur. Ouvrez manuellement " + AppUrl + "\n\n" + error.Message, "Gestion des courriers", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    internal static void ShowWindow()
    {
        if (appWindow == null) return;
        appWindow.Show();
        appWindow.WindowState = FormWindowState.Normal;
        appWindow.Activate();
        if (trayIcon != null) trayIcon.Visible = false;
    }

    internal static void MinimizeToTray()
    {
        if (trayIcon == null) return;
        trayIcon.Visible = true;
        trayIcon.ShowBalloonTip(2500, "Gestion des courriers", "L’application continue de fonctionner en arrière-plan.", ToolTipIcon.Info);
        appWindow.Hide();
    }

    internal static bool ConfirmQuit()
    {
        DialogResult result = MessageBox.Show("Arrêter Gestion des courriers et fermer le serveur local 127.0.0.1:8765 ?\n\nLes données déjà enregistrées dans le navigateur sont conservées.", "Quitter Gestion des courriers", MessageBoxButtons.YesNo, MessageBoxIcon.Question, MessageBoxDefaultButton.Button2);
        return result == DialogResult.Yes;
    }

    private static void Shutdown()
    {
        if (trayIcon != null)
        {
            trayIcon.Visible = false;
            trayIcon.Dispose();
            trayIcon = null;
        }
        if (listener != null)
        {
            try { listener.Stop(); } catch (Exception) { }
            try { listener.Close(); } catch (Exception) { }
            listener = null;
        }
        if (serverThread != null && serverThread.IsAlive) serverThread.Join(1500);
        if (singleInstance != null)
        {
            try { singleInstance.ReleaseMutex(); } catch (Exception) { }
            singleInstance.Dispose();
        }
    }
}

internal sealed class AppWindow : Form
{
    private Label statusLabel;

    internal AppWindow()
    {
        Text = "Gestion des courriers";
        Width = 610;
        Height = 365;
        StartPosition = FormStartPosition.CenterScreen;
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        MinimizeBox = false;
        BackColor = Color.White;
        Font = new Font("Segoe UI", 10F, FontStyle.Regular, GraphicsUnit.Point);

        Panel header = new Panel();
        header.Dock = DockStyle.Top;
        header.Height = 82;
        header.BackColor = Color.FromArgb(8, 123, 156);
        header.Padding = new Padding(24, 15, 24, 15);
        Label title = new Label();
        title.Text = "GESTION DES COURRIERS";
        title.ForeColor = Color.White;
        title.Font = new Font("Segoe UI", 19F, FontStyle.Bold, GraphicsUnit.Point);
        title.AutoSize = true;
        title.Location = new Point(24, 15);
        Label subtitle = new Label();
        subtitle.Text = "Application locale · Fonctionnement hors ligne";
        subtitle.ForeColor = Color.FromArgb(215, 237, 245);
        subtitle.AutoSize = true;
        subtitle.Location = new Point(25, 49);
        header.Controls.Add(title);
        header.Controls.Add(subtitle);
        Controls.Add(header);

        statusLabel = new Label();
        statusLabel.Text = "Le serveur local est démarré et prêt.";
        statusLabel.AutoSize = true;
        statusLabel.ForeColor = Color.FromArgb(36, 151, 125);
        statusLabel.Font = new Font("Segoe UI", 11F, FontStyle.Bold, GraphicsUnit.Point);
        statusLabel.Location = new Point(26, 108);
        Controls.Add(statusLabel);

        Label addressLabel = new Label();
        addressLabel.Text = "Adresse locale : http://127.0.0.1:8765/";
        addressLabel.AutoSize = true;
        addressLabel.ForeColor = Color.FromArgb(83, 104, 117);
        addressLabel.Location = new Point(26, 137);
        Controls.Add(addressLabel);

        Label info = new Label();
        info.Text = "L’application s’ouvre dans votre navigateur. Laissez cette fenêtre ouverte pendant l’utilisation.\nLes courriers sont enregistrés sur cet ordinateur, dans le navigateur.\nPensez à exporter une sauvegarde depuis Paramètres.";
        info.AutoSize = false;
        info.Width = 550;
        info.Height = 78;
        info.ForeColor = Color.FromArgb(83, 104, 117);
        info.Location = new Point(26, 173);
        Controls.Add(info);

        Button open = new Button();
        open.Text = "Ouvrir l’application";
        open.Width = 190;
        open.Height = 40;
        open.Location = new Point(26, 282);
        open.BackColor = Color.FromArgb(237, 123, 34);
        open.ForeColor = Color.White;
        open.FlatStyle = FlatStyle.Flat;
        open.Font = new Font("Segoe UI", 10F, FontStyle.Bold, GraphicsUnit.Point);
        open.Click += delegate { Program.OpenBrowser(); };
        Controls.Add(open);

        Button minimize = new Button();
        minimize.Text = "Réduire";
        minimize.Width = 110;
        minimize.Height = 40;
        minimize.Location = new Point(232, 282);
        minimize.FlatStyle = FlatStyle.Flat;
        minimize.FlatAppearance.BorderColor = Color.FromArgb(207, 220, 228);
        minimize.Click += delegate { Program.MinimizeToTray(); };
        Controls.Add(minimize);

        Button quit = new Button();
        quit.Text = "Quitter";
        quit.Width = 110;
        quit.Height = 40;
        quit.Location = new Point(358, 282);
        quit.FlatStyle = FlatStyle.Flat;
        quit.FlatAppearance.BorderColor = Color.FromArgb(207, 220, 228);
        quit.Click += delegate { if (Program.ConfirmQuit()) Close(); };
        Controls.Add(quit);

        FormClosing += delegate(object sender, FormClosingEventArgs args)
        {
            if (args.CloseReason == CloseReason.UserClosing && !Program.ConfirmQuit())
            {
                args.Cancel = true;
            }
        };

        Program.OpenBrowser();
    }
}
