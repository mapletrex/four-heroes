`music.wasm` is built from the files in this folder with clang 18 and wasm-ld, nothing else:

    for f in *.cpp; do clang --target=wasm32-unknown-unknown -O2 -w -std=c++17 -fno-exceptions -fno-rtti -fno-threadsafe-statics -ffreestanding -mbulk-memory -mnontrapping-fptoint -Iinclude -I. -include all.h -c $f; done
    wasm-ld --no-entry --gc-sections --allow-undefined --export=__wasm_call_ctors *.o -o music.wasm

You can change it and put your own build in place of `music.wasm`.
