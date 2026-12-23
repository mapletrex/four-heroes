// Small wrapper around at3_standalone (LGPL, from FFmpeg through PPSSPP): one decoder per slot
#include "all.h"
#include "at3_decoders.h"
#define E(n) __attribute__((export_name(#n)))
extern "C"{
static uint8_t heap[8<<20] __attribute__((aligned(16)));static uint32_t top;struct Hd{uint32_t size,free,pad[2];};
void *malloc(size_t n){n=(n+15)&~15u;for(uint32_t o=0;o<top;){Hd*h=(Hd*)(heap+o);if(h->free&&h->size>=n){h->free=0;return h+1;}o+=h->size+16;}if(top+n+16>sizeof heap)return 0;Hd*h=(Hd*)(heap+top);h->size=n;h->free=0;top+=n+16;return h+1;}
void *calloc(size_t a,size_t b){void*p=malloc(a*b);if(p)memset(p,0,a*b);return p;}void free(void*p){if(p)((Hd*)p)[-1].free=1;}
void *realloc(void*p,size_t n){void*q=malloc(n);if(p&&q){size_t o=((Hd*)p)[-1].size;memcpy(q,p,o<n?o:n);free(p);}return q;}
void *memcpy(void*d,const void*s,size_t n){__builtin_memcpy(d,s,n);return d;}void *memset(void*d,int c,size_t n){__builtin_memset(d,c,n);return d;}void *memmove(void*d,const void*s,size_t n){__builtin_memmove(d,s,n);return d;}int memcmp(const void*a,const void*b,size_t n){const uint8_t*x=(const uint8_t*)a,*y=(const uint8_t*)b;for(size_t i=0;i<n;i++)if(x[i]!=y[i])return x[i]-y[i];return 0;}
int printf(const char*,...){return 0;}int vprintf(const char*,va_list){return 0;}int vsnprintf(char*b,size_t n,const char*,va_list){if(n)*b=0;return 0;}int snprintf(char*b,size_t n,const char*,...){if(n)*b=0;return 0;}size_t strlen(const char*s){size_t n=0;while(s[n])n++;return n;}int abs(int x){return x<0?-x:x;}void abort(void){__builtin_trap();}
float sqrtf(float x){return __builtin_sqrtf(x);}double sqrt(double x){return __builtin_sqrt(x);}float floorf(float x){return __builtin_floorf(x);}double floor(double x){return __builtin_floor(x);}float fabsf(float x){return __builtin_fabsf(x);}double fabs(double x){return __builtin_fabs(x);}
float sinf(float x){return(float)sin(x);}float cosf(float x){return(float)cos(x);}float powf(float a,float b){return(float)pow(a,b);}float exp2f(float x){return(float)pow(2,x);}double exp2(double x){return pow(2,x);}long lrintf(float x){return(long)__builtin_rintf(x);}long lrint(double x){return(long)__builtin_rint(x);}
}
static ATRAC3Context *a3[8];static ATRAC3PContext *ap[8];static int chn[8];static uint8_t in[8192];static float L[4096],R[4096];static int16_t out[8192];
extern "C"{
E(inbuf) uint8_t *inbuf(){return in;}E(outbuf) int16_t *outbuf(){return out;}
E(open) int open(int s,int plus,int ch,int align,int ex){if(a3[s])atrac3_free(a3[s]);if(ap[s])atrac3p_free(ap[s]);a3[s]=0;ap[s]=0;chn[s]=ch;int al=align;if(plus)ap[s]=atrac3p_alloc(ch,&al);else a3[s]=atrac3_alloc(ch,&al,in,ex);return a3[s]||ap[s]?0:-1;}
E(flush) void flush(int s){if(a3[s])atrac3_flush_buffers(a3[s]);if(ap[s])atrac3p_flush_buffers(ap[s]);}
E(decode) int decode(int s,int n){float *o[2]={L,R};int k=0,r=-1;if(ap[s])r=atrac3p_decode_frame(ap[s],o,&k,in,n);else if(a3[s])r=atrac3_decode_frame(a3[s],o,&k,in,n);if(r<0||k<=0)return -1;float *q=chn[s]==1?L:R;for(int i=0;i<k;i++){float a=L[i]*32768,b=q[i]*32768;out[i*2]=a>32767?32767:a<-32768?-32768:(int16_t)a;out[i*2+1]=b>32767?32767:b<-32768?-32768:(int16_t)b;}return k;}
}
extern "C" void qsort(void*b,size_t n,size_t z,int(*f)(const void*,const void*)){uint8_t*p=(uint8_t*)b,t[64];for(size_t g=n/2;g;g/=2)for(size_t i=g;i<n;i++){memcpy(t,p+i*z,z);size_t j=i;for(;j>=g&&f(p+(j-g)*z,t)>0;j-=g)memcpy(p+j*z,p+(j-g)*z,z);memcpy(p+j*z,t,z);}}
