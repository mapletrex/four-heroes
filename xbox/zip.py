# puts the app and its helper files into one .zip that phones can open, too: folders are named in it, every file has normal rights, nothing special
import os, sys, zipfile
o = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__)); L = [("PortalPlayer.msix", os.path.join(o, "PortalPlayer.msix")), ("README.txt", os.path.join(here, "readme.txt")), ("Dependencies/", None)] + [("Dependencies/" + n, os.path.join(o, "dep", n)) for n in sorted(os.listdir(os.path.join(o, "dep")))]
with zipfile.ZipFile(os.path.join(o, "PortalPlayer-Xbox.zip"), "w") as z:
    for n, f in L:
        i = zipfile.ZipInfo(n, (2026, 12, 28, 12, 0, 0)); i.create_system = 3; i.external_attr = (0o100644 << 16) if f else (0o40755 << 16) | 0x10; i.compress_type = zipfile.ZIP_DEFLATED if f else zipfile.ZIP_STORED
        z.writestr(i, open(f, "rb").read() if f else b"")
with zipfile.ZipFile(os.path.join(o, "PortalPlayer-Xbox.zip")) as z: assert z.testzip() is None and len(z.namelist()) == len(L)
