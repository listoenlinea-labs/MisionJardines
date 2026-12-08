/* Shared page policy: browser navigation and server authorization. */
(function(root) {
  const admins = ['SUPER_ADMIN', 'ADMINISTRADOR'];
  const security = ['index.html','mapa.html','visitas.html','zkteco.html','conmutador.html','reportes.html','reporte.html','seguridad.html','eventos.html','tarjetas-rojas.html'];
  const resident = ['pagos.html','casa-club.html','anuncios.html','visitas.html','calendario.html'];
  const legacy = {
    MESA_DIRECTIVA: ['index.html','cuotas.html','pagos.html','bases_datos.html','zkteco.html','conmutador.html','anuncios.html','calendario.html','directorio.html','visitas.html'],
    MANTENIMIENTO: ['index.html','reportes.html','reporte.html','anuncios.html','calendario.html','directorio.html']
  };
  const pages = [...new Set([...security,...resident,'index.html','bases_datos.html','cuotas.html','anuncios.html','calendario.html','directorio.html','cuenta.html','viviendas.html','verificacion-cuentas.html','auto-users.html','analisis-cuotas.html','infraestructura.html','camaras.html'])];
  function canAccess(role, page) {
    if (page === 'camaras.html') return false; // Oculta temporalmente hasta completar la integración.
    if (!pages.includes(page)) return false;
    if (admins.includes(role)) return true;
    if (role === 'CONDOMINO') return resident.includes(page);
    const allowed = role === 'SEGURIDAD' ? security : legacy[role];
    return !!allowed && (page === 'cuenta.html' || (page === 'viviendas.html' && role !== 'SEGURIDAD') || allowed.includes(page));
  }
  const policy = { admins, pages, canAccess, landing: role => role === 'SEGURIDAD' ? 'conmutador.html' : role === 'CONDOMINO' ? 'pagos.html' : 'index.html' };
  if (typeof module !== 'undefined' && module.exports) module.exports = policy;
  else root.MJPermissions = policy;
})(typeof window !== 'undefined' ? window : globalThis);
