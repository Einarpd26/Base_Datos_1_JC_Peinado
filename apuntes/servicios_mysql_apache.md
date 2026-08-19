# Guía de servicios: MySQL, Apache y phpMyAdmin

Esta guía corresponde al entorno Ubuntu del curso. Los servicios instalados son:

- MySQL: `mysql.service`
- Apache: `apache2.service`
- phpMyAdmin: aplicación web servida por Apache; no tiene un servicio propio

> Los comandos que modifican servicios requieren `sudo` y la contraseña del usuario.

## 1. Conceptos básicos de systemd

`systemctl` permite controlar servicios en Ubuntu. Es importante distinguir estas acciones:

| Acción | Efecto inmediato | Próximo arranque |
|---|---:|---:|
| `start` | Inicia el servicio | No cambia |
| `stop` | Detiene el servicio | No cambia |
| `restart` | Reinicia el servicio | No cambia |
| `enable` | No lo inicia por sí solo | Activa el inicio automático |
| `disable` | No lo detiene por sí solo | Desactiva el inicio automático |
| `enable --now` | Inicia el servicio | Activa el inicio automático |
| `disable --now` | Detiene el servicio | Desactiva el inicio automático |

## 2. Apache con inicio manual

### Desactivar el inicio automático

Esta es la configuración recomendada cuando Apache solo se utiliza para practicar:

```bash
sudo systemctl disable apache2
```

El comando no detiene una instancia que ya esté ejecutándose. Para desactivarla y detenerla inmediatamente:

```bash
sudo systemctl disable --now apache2
```

### Iniciar y detener Apache manualmente

```bash
sudo systemctl start apache2
sudo systemctl stop apache2
sudo systemctl restart apache2
```

Después de iniciarlo, verificar:

```bash
systemctl status apache2
curl -I http://localhost/
```

phpMyAdmin estará disponible en:

```text
http://localhost/phpmyadmin/
```

### Volver a activar el inicio automático

```bash
sudo systemctl enable apache2
```

Para habilitarlo e iniciarlo en una sola operación:

```bash
sudo systemctl enable --now apache2
```

## 3. Controlar MySQL

```bash
# Consultar el estado
systemctl status mysql

# Iniciar, detener o reiniciar
sudo systemctl start mysql
sudo systemctl stop mysql
sudo systemctl restart mysql

# Activar o desactivar el inicio automático
sudo systemctl enable mysql
sudo systemctl disable mysql
```

Comprobar si MySQL está configurado para iniciar automáticamente:

```bash
systemctl is-enabled mysql
```

Comprobar si está ejecutándose:

```bash
systemctl is-active mysql
```

Los resultados más comunes son:

- `enabled`: inicio automático activado.
- `disabled`: inicio automático desactivado.
- `active`: servicio ejecutándose.
- `inactive`: servicio detenido.
- `failed`: el servicio intentó arrancar y falló.

## 4. Flujo recomendado para usar phpMyAdmin

phpMyAdmin necesita tanto MySQL como Apache:

```bash
sudo systemctl start mysql
sudo systemctl start apache2
```

Abrir `http://localhost/phpmyadmin/`. Al terminar:

```bash
sudo systemctl stop apache2
```

MySQL puede continuar activo para utilizarlo desde la terminal u otro cliente SQL. Si tampoco se necesita:

```bash
sudo systemctl stop mysql
```

## 5. Ver configuración y diagnosticar errores

### Estado detallado

```bash
systemctl status apache2
systemctl status mysql
```

### Registros recientes

```bash
journalctl -u apache2 -n 50 --no-pager
journalctl -u mysql -n 50 --no-pager
```

Para seguir nuevos mensajes en tiempo real, usar `-f`:

```bash
sudo journalctl -u apache2 -f
```

Salir con `Ctrl+C`.

### Validar Apache antes de reiniciarlo

```bash
sudo apache2ctl configtest
```

El resultado esperado es `Syntax OK`. Si hay un error, debe corregirse antes de reiniciar.

### Archivos y directorios importantes

| Ruta | Propósito |
|---|---|
| `/etc/apache2/apache2.conf` | Configuración principal de Apache |
| `/etc/apache2/sites-available/` | Sitios disponibles |
| `/etc/apache2/sites-enabled/` | Sitios habilitados |
| `/var/www/html/` | Raíz web predeterminada |
| `/var/log/apache2/` | Registros de Apache |
| `/etc/mysql/` | Configuración de MySQL |
| `/var/log/mysql/` | Registros de MySQL |
| `/etc/phpmyadmin/` | Configuración de phpMyAdmin |

## 6. Habilitar y deshabilitar sitios de Apache

```bash
# Habilitar un sitio
sudo a2ensite nombre-del-sitio.conf

# Deshabilitar un sitio
sudo a2dissite nombre-del-sitio.conf

# Validar y recargar sin cortar conexiones activas
sudo apache2ctl configtest
sudo systemctl reload apache2
```

Para módulos se utilizan `a2enmod` y `a2dismod`:

```bash
sudo a2enmod rewrite
sudo a2dismod rewrite
sudo systemctl restart apache2
```

No se deben editar directamente los enlaces de `sites-enabled`; se administran con `a2ensite` y `a2dissite`.

## 7. Comprobación rápida del entorno

```bash
systemctl is-enabled apache2
systemctl is-active apache2
systemctl is-enabled mysql
systemctl is-active mysql
mysql --version
php --version
apache2 -v
```

Esta comprobación separa dos conceptos fundamentales: **un servicio puede estar activo ahora y, al mismo tiempo, deshabilitado para el próximo arranque**.
