#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <pthread.h>
// horizon-marched sun shadow + sky occlusion on a height field.  in: float32 N*N metres; out: 2 float32 planes (sun, sky)
static int N;static float*H,*S,*A;static float cell,ex;
static inline float at(float x,float y){if(x<0)x=0;if(y<0)y=0;if(x>N-1.001f)x=N-1.001f;if(y>N-1.001f)y=N-1.001f;int i=(int)x,j=(int)y;float u=x-i,v=y-j;float*p=H+j*N+i;return (p[0]*(1-u)+p[1]*u)*(1-v)+(p[N]*(1-u)+p[N+1]*u)*v;}
static float sunaz,sunel;
static void*work(void*a){long t=(long)a;for(int y=(int)t;y<N;y+=2)for(int x=0;x<N;x++){
  float h=H[y*N+x];float gx=(at(x+1,y)-at(x-1,y))*ex/(2*cell),gy=(at(x,y+1)-at(x,y-1))*ex/(2*cell);
  float nl=1/sqrtf(gx*gx+gy*gy+1);float nx=-gx*nl,ny=-gy*nl,nz=nl;
  float sum=0;for(int k=0;k<9;k++){float az=sunaz+((k%3)-1)*.16f,el=sunel+((k/3)-1)*.10f;float dx=sinf(az),dy=-cosf(az),t0=tanf(el),occ=1;
    for(float s=1.5f;s<150;s*=1.17f){float r=(at(x+dx*s,y+dy*s)-h)*ex/(s*cell);float d=(r-t0)/(.05f+.02f);if(d>0){float o=1-d;if(o<occ)occ=o<0?0:o;if(occ<=0)break;}}
    float l=nx*dx*cosf(el)+ny*dy*cosf(el)+nz*sinf(el);sum+=(l>0?l:0)*occ;}
  S[y*N+x]=sum/9;
  float sky=0;for(int k=0;k<20;k++){float az=k*6.2831853f/20+.13f;float dx=cosf(az),dy=sinf(az),m=0;for(float s=1.2f;s<90;s*=1.32f){float r=(at(x+dx*s,y+dy*s)-h)*ex/(s*cell);if(r>m)m=r;}float sn=m/sqrtf(1+m*m);sky+=1-sn*sn;}
  A[y*N+x]=sky/20;}
 return 0;}
int main(int c,char**v){N=atoi(v[2]);cell=atof(v[3]);ex=atof(v[4]);sunaz=atof(v[5])*M_PI/180;sunel=atof(v[6])*M_PI/180;H=malloc(4L*N*N);S=malloc(4L*N*N);A=malloc(4L*N*N);
 FILE*f=fopen(v[1],"rb");if(fread(H,4,(long)N*N,f)!=(size_t)N*N)return 1;fclose(f);pthread_t p[2];for(long i=0;i<2;i++)pthread_create(p+i,0,work,(void*)i);for(int i=0;i<2;i++)pthread_join(p[i],0);
 f=fopen(v[7],"wb");fwrite(S,4,(long)N*N,f);fwrite(A,4,(long)N*N,f);fclose(f);return 0;}
