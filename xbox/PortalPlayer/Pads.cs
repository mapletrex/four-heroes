using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;
using Windows.Foundation;
using Windows.Gaming.Input;

namespace PortalPlayer
{
    [ComImport, Guid("5B0D3235-4DBA-4D44-865E-8F1D0E4FD04D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    unsafe interface IMemoryBufferByteAccess { void GetBuffer(out byte* buffer, out uint capacity); }

    /// All controllers, read 250 times a second on a thread of their own, straight into memory that the page can see: no letters, no waiting.
    /// Layout (32-bit numbers): 0 how often read, 1 controllers now; from 16 on, 16 for each of eight places:
    /// 0 here (counts up with each new controller), 1 buttons, 2 left trigger, 3 right trigger, 4 left x, 5 left y, 6 right x, 7 right y (floats)
    sealed unsafe class Pads
    {
        public const int Size = 4096, Places = 8;
        readonly Gamepad[] at = new Gamepad[Places];
        readonly int[] life = new int[Places];
        readonly DateTime[] rumbleEnd = new DateTime[Places];
        readonly object gate = new object();
        IMemoryBufferReference hold; int* mem; float* flt; Thread thread; volatile bool stop;
        public Action<string> Changed;
        public Action<string> Fallback; // when the shared memory does not work: a letter for each change
        string lastLetter;

        public Pads()
        {
            Gamepad.GamepadAdded += (s, g) => { Add(g); };
            Gamepad.GamepadRemoved += (s, g) => { lock (gate) for (int i = 0; i < Places; i++) if (at[i] == g) { at[i] = null; Changed?.Invoke("controller " + (i + 1) + " gone"); } };
            foreach (var g in Gamepad.Gamepads) Add(g);
        }

        void Add(Gamepad g)
        {
            lock (gate)
            {
                for (int i = 0; i < Places; i++) if (at[i] == g) return;
                for (int i = 0; i < Places; i++) if (at[i] == null) { at[i] = g; life[i]++; Changed?.Invoke("controller " + (i + 1) + " here" + (g.IsWireless ? "" : " (cable)")); return; }
            }
        }

        public void Start(IMemoryBufferReference r)
        {
            Stop();
            if (r != null) { ((IMemoryBufferByteAccess)(object)r).GetBuffer(out byte* p, out uint n); if (n < Size) throw new ArgumentException("small"); hold = r; mem = (int*)p; flt = (float*)p; }
            stop = false; thread = new Thread(Run) { IsBackground = true }; thread.Start();
        }

        public void Stop() { stop = true; thread?.Join(300); thread = null; mem = null; flt = null; hold = null; }

        void Run()
        {
            int n = 0;
            while (!stop)
            {
                int here = 0; System.Text.StringBuilder b = mem == null ? new System.Text.StringBuilder() : null;
                for (int i = 0; i < Places; i++)
                {
                    Gamepad g; int l; lock (gate) { g = at[i]; l = life[i]; }
                    if (g == null) { if (mem != null) mem[16 + 16 * i] = 0; continue; }
                    GamepadReading r;
                    try { r = g.GetCurrentReading(); } catch { continue; }
                    here++;
                    if (mem != null)
                    {
                        int o = 16 + 16 * i;
                        mem[o + 1] = (int)r.Buttons; flt[o + 2] = (float)r.LeftTrigger; flt[o + 3] = (float)r.RightTrigger;
                        flt[o + 4] = (float)r.LeftThumbstickX; flt[o + 5] = (float)r.LeftThumbstickY; flt[o + 6] = (float)r.RightThumbstickX; flt[o + 7] = (float)r.RightThumbstickY;
                        mem[o] = l;
                    }
                    else b.Append(i).Append(',').Append(l).Append(',').Append((int)r.Buttons).Append(',').Append(r.LeftTrigger.ToString("F2")).Append(',').Append(r.RightTrigger.ToString("F2")).Append(',').Append(r.LeftThumbstickX.ToString("F2")).Append(',').Append(r.LeftThumbstickY.ToString("F2")).Append(',').Append(r.RightThumbstickX.ToString("F2")).Append(',').Append(r.RightThumbstickY.ToString("F2")).Append(';');
                    if (rumbleEnd[i] != default(DateTime) && DateTime.UtcNow > rumbleEnd[i]) { rumbleEnd[i] = default(DateTime); try { g.Vibration = new GamepadVibration(); } catch { } }
                }
                if (mem != null) { mem[1] = here; mem[0] = ++n; Thread.Sleep(4); }
                else { var s = b.ToString(); if (s != lastLetter) { lastLetter = s; Fallback?.Invoke(s); } Thread.Sleep(8); }
            }
        }

        public void Rumble(int i, double low, double high, double lt, double rt, double ms)
        {
            Gamepad g; lock (gate) g = i >= 0 && i < Places ? at[i] : null;
            if (g == null) return;
            double c(double v) => Math.Max(0, Math.Min(1, v));
            try { g.Vibration = new GamepadVibration { LeftMotor = c(low), RightMotor = c(high), LeftTrigger = c(lt), RightTrigger = c(rt) }; rumbleEnd[i] = low + high + lt + rt > 0 ? DateTime.UtcNow.AddMilliseconds(Math.Min(ms, 5000)) : default(DateTime); }
            catch (Exception e) { Log.Line("rumble: " + e.Message); }
        }
    }
}
