// claude.exe for an arm's PATH: starts wrapper.mjs, beside it, with the same words
using System; using System.Diagnostics; using System.IO; using System.Reflection;
static class P { static int Main() {
  string line = Environment.CommandLine; int i = 0; bool q = false;
  while (i < line.Length && (q || line[i] != ' ')) { if (line[i] == '"') q = !q; i++; }
  string js = Path.Combine(Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location), "wrapper.mjs");
  var p = Process.Start(new ProcessStartInfo("node", "\"" + js + "\"" + line.Substring(i)) { UseShellExecute = false });
  p.WaitForExit(); return p.ExitCode; } }
