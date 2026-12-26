# Cursos d'água do OpenStreetMap (ODbL) na área da maquete, pela Overture Maps (GeoParquet público, lido por partes). Grava /tmp/rio/water.parquet.
import urllib.request,re,concurrent.futures as cf,time,io,sys
import pyarrow as pa,pyarrow.parquet as pq
B='https://overturemaps-us-west-2.s3.amazonaws.com/';R='release/2026-12-16.0/theme=base/type=water/'
x=urllib.request.urlopen(B+'?list-type=2&prefix='+R).read().decode();K=re.findall(r'<Key>(.*?)</Key><.*?<Size>(\d+)</Size>',x,re.S);print(len(K),'arquivos')
def faixa(u,a,b):
    for t in range(4):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers={'Range':f'bytes={a}-{b}'}),timeout=40).read()
        except Exception as e:er=e;time.sleep(1)
    raise er
class H(io.RawIOBase):
    def __init__(s,u,n):s.u=u;s.n=n;s.p=0;s.c0=max(0,n-3000000);s.c=faixa(u,s.c0,n-1)
    def seekable(s):return True
    def readable(s):return True
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.n+o;return s.p
    def tell(s):return s.p
    def read(s,k=-1):
        if k<0:k=s.n-s.p
        a=s.p;s.p+=k
        if a>=s.c0:return s.c[a-s.c0:a-s.c0+k]
        return faixa(s.u,a,a+k-1) if k else b''
    def readinto(s,b):d=s.read(len(b));b[:len(d)]=d;return len(d)
W,S,E,N=-43.99,-20.68,-43.25,-20.12
def um(k,n):
    f=pq.ParquetFile(pa.PythonFile(H(B+k,int(n)),'r'));md=f.metadata;c={md.schema.column(i).path:i for i in range(md.num_columns)};g=[]
    for i in range(md.num_row_groups):
        r=md.row_group(i);s={q:r.column(c['bbox.'+q]).statistics for q in('xmin','xmax','ymin','ymax')}
        if s['xmin'].min<E and s['xmax'].max>W and s['ymin'].min<N and s['ymax'].max>S:g.append(i)
    if not g:return None
    t=f.read_row_groups(g,columns=['id','bbox','subtype','class','names','sources','geometry','is_intermittent','is_salt'])
    import pyarrow.compute as pc
    b=t['bbox'].combine_chunks();b=b if isinstance(b,pa.StructArray) else b.chunk(0)
    m=pc.and_(pc.and_(pc.less(b.field('xmin'),E),pc.greater(b.field('xmax'),W)),pc.and_(pc.less(b.field('ymin'),N),pc.greater(b.field('ymax'),S)))
    return t.filter(m)
t=time.time();L=[]
with cf.ThreadPoolExecutor(8) as ex:
    fs={ex.submit(um,*k):k for k in K}
    for f in cf.as_completed(fs):
        try:
            a=f.result()
            if a is not None:print(fs[f][0][-22:],a.num_rows,round(time.time()-t));L.append(a) if a.num_rows else 0
        except Exception as e:print('ERR',repr(e)[:200])
a=pa.concat_tables(L);pq.write_table(a,'/tmp/rio/water.parquet');d=a.to_pandas();print(d.groupby(['subtype','class']).size());print(d.sources.iloc[0])
