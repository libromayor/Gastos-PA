# Gastos · P&A Cleaning Services LLC

## 1. Supabase (una sola vez)
1. Crea un proyecto nuevo (o usa uno existente) en supabase.com.
2. **SQL Editor > New query**: pega todo `supabase_setup.sql` y dale **Run**.
3. **Authentication > Users > Add user > Create new user**: crea una cuenta para ti y otra para ella (correo + contraseña, marca "Auto Confirm User").
4. **Authentication > Sign In / Providers > Email**: desactiva "Allow new users to sign up" para que nadie más pueda crear cuenta.
5. **Project Settings > API**: copia la **Project URL** y la clave **anon public**.

## 2. Configurar la app
Abre `index.html`, busca `CONFIG` cerca del final y pega la URL y la anon key.
(La anon key es pública por diseño; la seguridad la dan las cuentas y las reglas del SQL.)

## 3. Publicar en GitHub Pages
1. Repo nuevo (ej. `Gastos-PA`) y sube `index.html` y `logo.png` e `icon.png`.
2. **Settings > Pages > Deploy from a branch > main / root**.
3. Abre el link en el celular y usa "Añadir a pantalla de inicio".

## Logo
El logo sale de tu tarjeta (`logo.png`; `icon.png` es el ícono para la pantalla de inicio). Colores: azul marino y turquesa de la tarjeta.
