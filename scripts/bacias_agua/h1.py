import numpy
if not hasattr(numpy,"in1d"): numpy.in1d=numpy.isin
import numpy as np, rasterio, geopandas as gpd, pandas as pd
from rasterio.warp import reproject, Resampling
from rasterio.features import rasterize
from pysheds.grid import Grid
import warnings; warnings.filterwarnings('ignore')
res=30; x0,x1,y0,y1=600000,682000,7706000,7780000
W=(x1-x0)//res; H=(y1-y0)//res; tr=rasterio.Affine(res,0,x0,0,-res,y1)
g=np.full((H,W),np.nan,'float32'); c=np.full((H,W),np.nan,'float32')
with rasterio.open('/tmp/dem/gem_dtm.tif') as r: reproject(rasterio.band(r,1),g,dst_transform=tr,dst_crs='EPSG:32723',resampling=Resampling.average)
with rasterio.open('/tmp/dem/cop.tif') as r: reproject(rasterio.band(r,1),c,dst_transform=tr,dst_crs='EPSG:32723',resampling=Resampling.bilinear)
bad=np.isnan(g)|(np.abs(g-c)>50); off=np.nanmedian((g-c)[~bad])
z=np.where(bad,c+off,g); print('preenchido %.2f%%'%(100*bad.mean()),'offset',off)
T=pd.concat([gpd.read_file(f'/tmp/bho/ide_0101_{b}_hidro_otto_lin.json') for b in ['do','sf']]).to_crs(32723)
T.to_file('/tmp/hid/igam_lin.gpkg')
st=rasterize([(geom,1) for geom in T.geometry],out_shape=(H,W),transform=tr,all_touched=False).astype(bool)
zb=z-np.where(st,15,0)
np.save('/tmp/hid/z30.npy',z.astype('float32')); np.save('/tmp/hid/st30.npy',st)
p='/tmp/hid/zb.tif'
with rasterio.open(p,'w',driver='GTiff',width=W,height=H,count=1,dtype='float32',crs='EPSG:32723',transform=tr) as o:o.write(zb.astype('float32'),1)
G=Grid.from_raster(p); dem=G.read_raster(p)
f=G.resolve_flats(G.fill_depressions(G.fill_pits(dem)))
fd=G.flowdir(f); acc=G.accumulation(fd)
np.save('/tmp/hid/fd.npy',np.asarray(fd)); np.save('/tmp/hid/acc.npy',np.asarray(acc).astype('float32'))
print('ok',W,H,float(np.asarray(acc).max())*900/1e6,'km2')
