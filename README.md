# Base de Datos I — Repositorio personal

Repositorio de aprendizaje y trabajos personales para la materia Base de Datos I de la UAGRM.

## Estructura

```text
.
├── apuntes/                  # Guías y notas propias
├── planificacion/            # Planes y seguimiento de estudio
├── practicas/                # Ejercicios resueltos
├── proyecto/                 # Proyecto de la materia
└── inf312-base-de-datos/     # Material del profesor, ignorado por Git
```

## Documentos actuales

- [Administración de MySQL, Apache y phpMyAdmin](./apuntes/servicios_mysql_apache.md)
- [Plan de estudio para el primer parcial](./planificacion/primer_parcial.md)

## Repositorio del profesor

`inf312-base-de-datos/` conserva su propio historial Git y su remoto original. Se mantiene sin modificaciones para poder actualizarlo de forma independiente:

```bash
git -C inf312-base-de-datos pull --ff-only
```

Los apuntes, ejercicios y entregas personales deben guardarse fuera de ese directorio.

