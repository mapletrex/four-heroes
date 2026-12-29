using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

namespace Vitro
{
    /// One thing in a folder. Size -1 = folder. Time and Made: milliseconds since 1970.
    sealed class Item { public string Name; public bool Dir, Hidden, Locked, Link; public long Size, Time, Made; public uint Attr; }

    /// A sentence for the person in front of the television
    sealed class Said : Exception { public Said(string s) : base(s) { } }

    /// The file calls of Windows. Every call first goes the way that is meant for apps (…FromApp: it asks the system for the app's rights),
    /// and when that does not work the plain way. On the Xbox sometimes one works and sometimes the other.
    static unsafe class Native
    {
        const string A = "api-ms-win-core-file-fromapp-l1-1-0.dll", K = "kernel32.dll";
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct Found { public uint Attr; public uint c0, c1, a0, a1, w0, w1; public uint SizeHigh, SizeLow, r0, r1; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string Name; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 14)] public string Short; }
        [StructLayout(LayoutKind.Sequential)] struct Data { public uint Attr; public uint c0, c1, a0, a1, w0, w1; public uint SizeHigh, SizeLow; }

        [DllImport(A, EntryPoint = "CreateFileFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr Open1(string n, uint acc, uint share, IntPtr sa, uint how, uint flags, IntPtr t);
        [DllImport(K, EntryPoint = "CreateFileW", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr Open2(string n, uint acc, uint share, IntPtr sa, uint how, uint flags, IntPtr t);
        [DllImport(A, EntryPoint = "FindFirstFileExFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr Find1(string n, int level, out Found f, int op, IntPtr x, uint flags);
        [DllImport(K, EntryPoint = "FindFirstFileExW", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr Find2(string n, int level, out Found f, int op, IntPtr x, uint flags);
        [DllImport(K, EntryPoint = "FindNextFileW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool FindNext(IntPtr h, out Found f);
        [DllImport(K, SetLastError = true)] static extern bool FindClose(IntPtr h);
        [DllImport(A, EntryPoint = "DeleteFileFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Del1(string n);
        [DllImport(K, EntryPoint = "DeleteFileW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Del2(string n);
        [DllImport(A, EntryPoint = "RemoveDirectoryFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Rmd1(string n);
        [DllImport(K, EntryPoint = "RemoveDirectoryW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Rmd2(string n);
        [DllImport(A, EntryPoint = "CreateDirectoryFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Mkd1(string n, IntPtr sa);
        [DllImport(K, EntryPoint = "CreateDirectoryW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Mkd2(string n, IntPtr sa);
        [DllImport(A, EntryPoint = "MoveFileFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Mov1(string a, string b);
        [DllImport(K, EntryPoint = "MoveFileExW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Mov2(string a, string b, uint flags);
        [DllImport(A, EntryPoint = "GetFileAttributesExFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Inf1(string n, int level, out Data d);
        [DllImport(K, EntryPoint = "GetFileAttributesExW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Inf2(string n, int level, out Data d);
        [DllImport(A, EntryPoint = "SetFileAttributesFromAppW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Att1(string n, uint a);
        [DllImport(K, EntryPoint = "SetFileAttributesW", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool Att2(string n, uint a);
        [DllImport(K)] static extern uint GetLogicalDrives();
        [DllImport(K, CharSet = CharSet.Unicode, SetLastError = true)] static extern bool GetDiskFreeSpaceExW(string n, out ulong free, out ulong total, out ulong all);
        [DllImport(K, CharSet = CharSet.Unicode, SetLastError = true)] static extern bool GetVolumeInformationW(string root, StringBuilder name, uint n, out uint serial, out uint max, out uint flags, StringBuilder fs, uint m);
        [DllImport(K, CharSet = CharSet.Unicode)] static extern uint GetDriveTypeW(string root);
        [DllImport(K, SetLastError = true)] internal static extern bool CloseHandle(IntPtr h);
        [DllImport(K, SetLastError = true)] internal static extern bool ReadFile(IntPtr h, byte* b, uint n, out uint got, IntPtr o);
        [DllImport(K, SetLastError = true)] internal static extern bool WriteFile(IntPtr h, byte* b, uint n, out uint put, IntPtr o);
        [DllImport(K, SetLastError = true)] internal static extern bool SetFilePointerEx(IntPtr h, long to, out long now, uint from);
        [DllImport(K, SetLastError = true)] internal static extern bool SetEndOfFile(IntPtr h);
        [DllImport(K, SetLastError = true)] internal static extern bool GetFileSizeEx(IntPtr h, out long n);
        [DllImport(K, SetLastError = true)] internal static extern bool FlushFileBuffers(IntPtr h);
        [DllImport(K, SetLastError = true)] internal static extern bool SetFileTime(IntPtr h, long* made, long* read, long* written);

        static readonly IntPtr Bad = new IntPtr(-1); const long Epoch = 116444736000000000L; public const uint Dir = 16, Hid = 2, Ro = 1, Sys = 4, LinkA = 1024;
        static long Ms(uint lo, uint hi) { var t = (long)hi << 32 | lo; return t == 0 ? 0 : (t - Epoch) / 10000; }
        /// names longer than the old limit need a mark in front
        static string L(string p) => p.Length < 240 || p.StartsWith(@"\\") ? p : @"\\?\" + p;
        static int Err => Marshal.GetLastWin32Error();
        /// the first way's reason is the more honest one, except when it only said "not found" for something that the other way could see
        static int Worse(int a, int b) => a == 0 ? b : a == 5 || b == 0 ? a : b == 5 || b == 19 || b == 32 || b == 112 ? b : a;

        public static string Why(int e, string p = "")
        {
            var n = p.Length > 0 ? "“" + Path.GetFileName(p.TrimEnd('\\')) + "”" : "This"; if (n == "“”") n = p;
            switch (e)
            {
                case 2: case 3: return n + " is not there any more.";
                case 5: return "The Xbox does not let Vitro do this with " + (n == "This" ? "it" : n) + ".";
                case 15: case 55: case 433: case 1167: case 1617: return "The drive was unplugged.";
                case 19: return "This drive can only be read, not changed.";
                case 21: return "The drive is not ready yet. Wait a few seconds and try again.";
                case 23: case 1117: return "The drive reports an error while reading. It may be damaged.";
                case 32: case 33: return n + " is being used by something else right now.";
                case 39: case 112: return "There is not enough room on the drive.";
                case 80: case 183: return "There is already something with this name.";
                case 123: case 161: return "This name is not allowed.";
                case 145: return "The folder is not empty.";
                case 206: return "The names of the folders are too long together.";
                case 223: return "This file is too big for the drive's format (FAT32 only takes files below 4 GB).";
                case 1392: case 1393: return "The drive has a damaged spot. Check it on a PC.";
                default: return "The Xbox said no (" + new System.ComponentModel.Win32Exception(e).Message.TrimEnd('.', ' ') + ", " + e + ").";
            }
        }
        public static Said Fail(int e, string p = "") => new Said(Why(e, p));

        public static IntPtr Open(string p, uint acc, uint share, uint how, uint flags)
        {
            p = L(p); var h = Open1(p, acc, share, IntPtr.Zero, how, flags, IntPtr.Zero); if (h != Bad && h != IntPtr.Zero) return h; int a = Err;
            h = Open2(p, acc, share, IntPtr.Zero, how, flags, IntPtr.Zero); if (h != Bad && h != IntPtr.Zero) return h; throw new OpenError(Worse(a, Err), p);
        }
        internal sealed class OpenError : IOException { public readonly int Code; public OpenError(int c, string p) : base(Why(c, p)) { Code = c; } }

        public static IEnumerable<Item> List(string dir)
        {
            var L_ = new List<Item>(); var pat = L(dir.EndsWith("\\") ? dir + "*" : dir + "\\*");
            var h = Find1(pat, 1, out Found f, 0, IntPtr.Zero, 2); int a = 0; if (h == Bad || h == IntPtr.Zero) { a = Err; h = Find2(pat, 1, out f, 0, IntPtr.Zero, 2); }
            if (h == Bad || h == IntPtr.Zero) { int b = Err; if (a == 2 && b == 2) return L_; /* an empty drive has not even "." */ throw new OpenError(Worse(a, b), dir); }
            try { do { if (f.Name == "." || f.Name == "..") continue; bool d = (f.Attr & Dir) != 0; L_.Add(new Item { Name = f.Name, Dir = d, Attr = f.Attr, Hidden = (f.Attr & Hid) != 0, Locked = (f.Attr & Ro) != 0, Link = (f.Attr & LinkA) != 0 && (f.r0 == 0xA000000C || f.r0 == 0xA0000003), Size = d ? -1 : (long)f.SizeHigh << 32 | f.SizeLow, Time = Ms(f.w0, f.w1), Made = Ms(f.c0, f.c1) }); } while (FindNext(h, out f)); int e = Err; if (e != 18 && e != 0) throw new OpenError(e, dir); }
            finally { FindClose(h); }
            return L_;
        }

        public static Item Info(string p)
        {
            var q = L(p.Length == 3 ? p : p.TrimEnd('\\')); if (!Inf1(q, 0, out Data d) && !Inf2(q, 0, out d)) return null;
            bool dir = (d.Attr & Dir) != 0; return new Item { Name = Path.GetFileName(p.TrimEnd('\\')), Dir = dir, Attr = d.Attr, Hidden = (d.Attr & Hid) != 0, Locked = (d.Attr & Ro) != 0, Link = (d.Attr & LinkA) != 0, Size = dir ? -1 : (long)d.SizeHigh << 32 | d.SizeLow, Time = Ms(d.w0, d.w1), Made = Ms(d.c0, d.c1) };
        }

        static void Two(Func<bool> a, Func<bool> b, string p) { if (a()) return; int e = Err; if (b()) return; throw new OpenError(Worse(e, Err), p); }
        public static void MkDir(string p) => Two(() => Mkd1(L(p), IntPtr.Zero), () => Mkd2(L(p), IntPtr.Zero), p);
        public static void Attr(string p, uint a) { try { Two(() => Att1(L(p), a), () => Att2(L(p), a), p); } catch (IOException) { } }
        public static void DeleteFile(string p) { try { Two(() => Del1(L(p)), () => Del2(L(p)), p); } catch (OpenError e) when (e.Code == 5) { Attr(p, 128); Two(() => Del1(L(p)), () => Del2(L(p)), p); } }
        public static void DeleteDir(string p) { try { Two(() => Rmd1(L(p)), () => Rmd2(L(p)), p); } catch (OpenError e) when (e.Code == 5) { Attr(p, 128); Two(() => Rmd1(L(p)), () => Rmd2(L(p)), p); } }
        public static void Move(string a, string b) => Two(() => Mov1(L(a), L(b)), () => Mov2(L(a), L(b), 0), a);

        public static uint Drives() { try { return GetLogicalDrives(); } catch { return 0; } }
        [StructLayout(LayoutKind.Sequential)] struct Full { public long Total, Mine, Free; public uint Sectors, Bytes; } [DllImport("ntdll.dll")] static extern int NtQueryVolumeInformationFile(IntPtr h, IntPtr* io, void* o, uint n, int what);
        [DllImport(K, CharSet = CharSet.Unicode, SetLastError = true)] static extern bool GetVolumeInformationByHandleW(IntPtr h, StringBuilder name, uint n, out uint serial, out uint max, out uint flags, StringBuilder fs, uint m);
        static IntPtr Look(string dir) { foreach (var acc in new uint[] { 0, 1, 0x80 }) try { return Open(dir, acc, 7, 3, 0x02000000); } catch (IOException) { } return IntPtr.Zero; }
        /// Free room and size of the drive that holds p. The top of a drive may be closed to apps while a folder below it is open: then that one is asked.
        public static bool Space(string p, out long free, out long total)
        {
            if (Space1(p, out free, out total)) return true; var h = Look(p); if (h != IntPtr.Zero) try { Full f; var io = stackalloc IntPtr[2]; if (NtQueryVolumeInformationFile(h, io, &f, 32, 7) == 0) { long u = (long)f.Sectors * f.Bytes; free = f.Mine * u; total = f.Total * u; if (total > 0) return true; } } catch (Exception e) { Log.Line("room: " + e.Message); } finally { CloseHandle(h); }
            if (p.Length == 3) try { int k = 0; foreach (var i in List(p)) if (i.Dir && !i.Link && k++ < 12 && Space1(p + i.Name, out free, out total)) return true; } catch (IOException) { } return false;
        }
        static bool Space1(string p, out long free, out long total) { free = total = 0; try { if (!GetDiskFreeSpaceExW(p, out ulong f, out ulong t, out ulong _)) return false; free = (long)f; total = (long)t; return true; } catch { return false; } }
        public static void Volume(string root, out string name, out string fs, out uint serial) { name = fs = ""; serial = 0; try { var a = new StringBuilder(261); var b = new StringBuilder(261); if (GetVolumeInformationW(root, a, 261, out serial, out uint _, out uint _, b, 261)) { name = a.ToString(); fs = b.ToString(); return; } } catch { } var h = Look(root); if (h != IntPtr.Zero) try { var a = new StringBuilder(261); var b = new StringBuilder(261); if (GetVolumeInformationByHandleW(h, a, 261, out serial, out uint _, out uint _, b, 261)) { name = a.ToString(); fs = b.ToString(); } } catch (Exception e) { Log.Line("name of the drive: " + e.Message); } finally { CloseHandle(h); } }
        public static uint Kind(string root) { try { return GetDriveTypeW(root); } catch { return 0; } }
        /// May something new be put here? Asked without changing anything
        public static bool CanAdd(string dir) { try { CloseHandle(Open(dir, 2, 7, 3, 0x02000000)); return true; } catch { return false; } }

        public static HandleStream Read(string p, bool all = true) => new HandleStream(Open(p, 0x80000000, 7, 3, all ? 0x08000000u : 0x10000000u), false, p);
        public static HandleStream Create(string p, long size) { var s = new HandleStream(Open(p, 0xC0000000, 1, 2, 0x08000080), true, p); if (size > 1 << 20) try { s.SetLength(size); s.Position = 0; } catch { s.Dispose(); try { DeleteFile(p); } catch { } throw; } return s; }
    }

    /// A file as .NET likes it, over our own handle
    sealed unsafe class HandleStream : Stream
    {
        IntPtr h; readonly bool write; readonly string path; long at; public HandleStream(IntPtr h, bool write, string path) { this.h = h; this.write = write; this.path = path; }
        public override bool CanRead => !write; public override bool CanSeek => true; public override bool CanWrite => write;
        static Exception E(string p) => new IOException(Native.Why(Marshal.GetLastWin32Error(), p));
        public override long Length { get { if (!Native.GetFileSizeEx(h, out long n)) throw E(path); return n; } }
        public override long Position { get => at; set => Seek(value, SeekOrigin.Begin); }
        public override long Seek(long o, SeekOrigin w) { if (!Native.SetFilePointerEx(h, o, out long n, (uint)w)) throw E(path); return at = n; }
        public override int Read(byte[] b, int o, int n) { if (n == 0) return 0; if (o < 0 || n < 0 || o + n > b.Length) throw new ArgumentOutOfRangeException(); fixed (byte* p = b) { if (!Native.ReadFile(h, p + o, (uint)n, out uint g, IntPtr.Zero)) { if (Marshal.GetLastWin32Error() == 38) return 0; throw E(path); } at += g; return (int)g; } }
        public override void Write(byte[] b, int o, int n) { if (o < 0 || n < 0 || o + n > b.Length) throw new ArgumentOutOfRangeException(); while (n > 0) fixed (byte* p = b) { if (!Native.WriteFile(h, p + o, (uint)n, out uint g, IntPtr.Zero)) throw E(path); if (g == 0) throw new IOException(Native.Why(112)); o += (int)g; n -= (int)g; at += g; } }
        public override void SetLength(long n) { var was = at; Seek(n, SeekOrigin.Begin); if (!Native.SetEndOfFile(h)) throw E(path); Seek(Math.Min(was, n), SeekOrigin.Begin); }
        public void Times(long ms, long made = 0) { if (ms <= 0) return; long t = ms * 10000 + 116444736000000000L, m = made > 0 ? made * 10000 + 116444736000000000L : 0; Native.SetFileTime(h, made > 0 ? &m : null, null, &t); }
        public override void Flush() { }
        public void ToDisk() { if (write) Native.FlushFileBuffers(h); }
        protected override void Dispose(bool d) { if (h != IntPtr.Zero) { Native.CloseHandle(h); h = IntPtr.Zero; } base.Dispose(d); }
        ~HandleStream() { Dispose(false); }
    }
}
