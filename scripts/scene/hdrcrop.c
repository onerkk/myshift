/* hdrcrop in.hdr out.raw row0 row1 : decodes Radiance RLE rows row0..row1-1 to RGBE bytes */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(int c,char**v){FILE*f=fopen(v[1],"rb"),*o=fopen(v[2],"wb");int r0=atoi(v[3]),r1=atoi(v[4]);char l[512];int W=0,H=0;
 while(fgets(l,512,f)){if(l[0]=='-'&&l[1]=='Y'){sscanf(l,"-Y %d +X %d",&H,&W);break;}}
 fprintf(stderr,"%d %d\n",W,H);unsigned char*s=malloc(W*4),*q=malloc(W*4);
 for(int y=0;y<r1;y++){unsigned char h[4];if(fread(h,1,4,f)!=4)return 2;if(h[0]!=2||h[1]!=2||(h[2]<<8|h[3])!=W){fprintf(stderr,"flat row %d\n",y);return 3;}
  for(int k=0;k<4;k++){int x=0;while(x<W){int n=fgetc(f);if(n>128){n-=128;int b=fgetc(f);memset(s+k*W+x,b,n);x+=n;}else{if(fread(s+k*W+x,1,n,f)!=n)return 4;x+=n;}}}
  if(y>=r0){for(int x=0;x<W;x++)for(int k=0;k<4;k++)q[x*4+k]=s[k*W+x];fwrite(q,1,W*4,o);}}
 return 0;}
