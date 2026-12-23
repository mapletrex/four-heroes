#pragma once
#include <stdint.h>
#include <stddef.h>
#include <stdarg.h>
#include <limits.h>
extern "C"{void *malloc(size_t);void *calloc(size_t,size_t);void free(void*);void *realloc(void*,size_t);void *memcpy(void*,const void*,size_t);void *memset(void*,int,size_t);void *memmove(void*,const void*,size_t);int memcmp(const void*,const void*,size_t);
double sin(double);double cos(double);double pow(double,double);double exp2(double);double sqrt(double);double floor(double);float sinf(float);float cosf(float);float powf(float,float);float sqrtf(float);float exp2f(float);float floorf(float);long lrintf(float);long lrint(double);double atan2(double,double);double fabs(double);float fabsf(float);double log2(double);float log2f(float);double ldexp(double,int);
int printf(const char*,...);int vprintf(const char*,va_list);int vsnprintf(char*,size_t,const char*,va_list);int snprintf(char*,size_t,const char*,...);int abs(int);size_t strlen(const char*);void abort(void);}
#ifndef M_PI
#define M_PI 3.14159265358979323846
#define M_SQRT2 1.41421356237309504880
#define M_SQRT1_2 0.70710678118654752440
#endif
#define EINVAL 22
#define ENOMEM 12
#define INFINITY __builtin_inff()
#define NAN __builtin_nanf("")
#define assert(x)
extern "C" void qsort(void*,size_t,size_t,int(*)(const void*,const void*));
