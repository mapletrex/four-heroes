Vitro for Xbox (Dev Mode, Series X and Series S)

1. On the Xbox open Dev Home and switch Remote Access on. It shows an address like https://192.168.1.20:11443
2. Open that address on a PC or phone in the same Wi-Fi. The browser warns about the certificate: that is normal for this page, go on.
3. My games and apps, Add. Choose Vitro.msix.
4. Next. Add everything from the folder Dependencies. Start.
5. On the Xbox: Dev Home, Vitro, press the View button, View details, App type: Game. Then start it.

USB drives: NTFS is the best format, and such a drive must let apps in once. On a PC, open cmd as administrator and type (with the right letter):
icacls E:\ /grant *S-1-15-2-1:(OI)(CI)F *S-1-5-11:(OI)(CI)F /T
