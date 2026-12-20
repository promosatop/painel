import rasterio, numpy as np
from rasterio.windows import from_bounds
U='https://storage.googleapis.com/climate-and-sustainability/gem-15/m30_m50/wm44sm21/%s/zall/mosaic.tif'
bx=(646000,7736000,666000,7754000)
for b in ['dtm','dsm']:
  with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'):
    with rasterio.open(U%b) as r:
      print(b,r.count,r.descriptions,r.res)
      w=from_bounds(*bx,transform=r.transform); a=r.read(1,window=w)
      prof=r.profile; prof.update(width=a.shape[1],height=a.shape[0],transform=r.window_transform(w),count=1,driver='GTiff',compress='deflate',tiled=False,blockxsize=None,blockysize=None)
      prof.pop('blockxsize');prof.pop('blockysize');prof['tiled']=False
      with rasterio.open(f'/tmp/cor/{b}.tif','w',**prof) as o:o.write(a,1)
      print(a.shape,np.nanmin(a),np.nanmax(a),np.isnan(a).mean())
