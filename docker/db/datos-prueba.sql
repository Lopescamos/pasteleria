-- Solo para el entorno local: un producto oculto, para comprobar que la página no lo muestra.
insert into public.productos (id, seccion, grupo, orden, activo, nombre, titulo, titulo_em, descripcion, precio, imagen_url, imagen_alt)
values ('prueba-oculta', 'carta', 'tortas', 99, false, 'Torta oculta (prueba)', 'Torta', 'oculta', 'Solo debe verse en el panel.', 1, 'img/torta-chocolate.jpg', 'Producto de prueba')
on conflict (id) do nothing;
