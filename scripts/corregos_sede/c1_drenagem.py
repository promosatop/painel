import numpy
if not hasattr(numpy,"in1d"): numpy.in1d=numpy.isin
import numpy as np, rasterio
from pysheds.grid import Grid
from scipy import ndimage
r=rasterio.open('/tmp/cor/dtm.tif'); z=r.read(1); tr=r.transform
s=rasterio.open('/tmp/cor/dsm.tif').read(1)
bad=np.isnan(z); print('nan',bad.mean())
if bad.any():
    idx=ndimage.distance_transform_edt(bad,return_distances=False,return_indices=True); z=z[tuple(idx)]
prof=r.profile; prof.update(dtype='float32',nodata=-9999)
with rasterio.open('/tmp/cor/dtm_f.tif','w',**prof) as o:o.write(z.astype('float32'),1)
G=Grid.from_raster('/tmp/cor/dtm_f.tif'); dem=G.read_raster('/tmp/cor/dtm_f.tif')
f=G.resolve_flats(G.fill_depressions(G.fill_pits(dem)))
fd=G.flowdir(f); acc=G.accumulation(fd)
np.save('/tmp/cor/fd.npy',np.asarray(fd)); np.save('/tmp/cor/acc.npy',np.asarray(acc).astype('float32')); np.save('/tmp/cor/zf.npy',np.asarray(f).astype('float32'))
print('fill depth max',float((np.asarray(f)-z).max()), 'acc max km2',float(np.asarray(acc).max())*225/1e6)
