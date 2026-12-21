# Drenagem D8 no GEM-15 (15 m) em toda a área da maquete 3D. Entrada: /tmp/rio/dtm.tif (ver r0 no LEIA-ME).
import numpy
if not hasattr(numpy,"in1d"): numpy.in1d=numpy.isin
import numpy as np, rasterio
from pysheds.grid import Grid
from scipy import ndimage
D='/tmp/rio/'
r=rasterio.open(D+'dtm.tif'); z=r.read(1)
bad=np.isnan(z); print('sem dado',bad.mean())
if bad.any():
    idx=ndimage.distance_transform_edt(bad,return_distances=False,return_indices=True); z=z[tuple(idx)]
prof=r.profile; prof.update(dtype='float32',nodata=-9999)
with rasterio.open(D+'dtm_f.tif','w',**prof) as o:o.write(z.astype('float32'),1)
G=Grid.from_raster(D+'dtm_f.tif'); dem=G.read_raster(D+'dtm_f.tif')
f=G.resolve_flats(G.fill_depressions(G.fill_pits(dem)))
fd=G.flowdir(f)
for it in range(4):  # o resolve_flats pode deixar poços pequenos: preenche de novo até não sobrar nenhum
    n=int((np.asarray(fd)<0).sum()); print('poços/planos sem saída',n)
    if n==0: break
    f=G.resolve_flats(G.fill_depressions(f)); fd=G.flowdir(f)
acc=G.accumulation(fd)
np.save(D+'fd.npy',np.asarray(fd).astype('int16')); np.save(D+'acc.npy',np.asarray(acc).astype('float32'))
print('área máxima km2',float(np.asarray(acc).max())*225/1e6)
