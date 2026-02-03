# SAVQonnect — Démo Versioning AV (HTML/CSS/JS)

Cette démo statique matérialise le futur module **Versioning AV** de SAVQonnect :
- Programmes compilés par intégrateurs (Q-SYS / RTI)
- Versioning automatique (v1…vN)
- Changelog officiel + commentaires terrain
- Déploiements par contrôleurs et par salles
- Pipeline MinIO (S3) via URLs présignées (zéro surcharge backend)
- Publication idempotente de notes Podio par salle (simulation)

## Lancer
Ouvre simplement `index.html` dans un navigateur moderne (Chrome/Edge/Firefox).

> Aucun backend requis. Les données sont simulées dans `app.js`.

## Navigation
- **Vue d’ensemble** : concepts clés
- **Registre** : liste filtrable + actions “Détails” et “LIST CTRL”
- **Release vX** : changelog, compatibilité, déploiements, commentaires, Podio
- **Pipeline** : presign PUT/GET (S3)
- **Permissions** : RBAC (viewer/commenter/release_editor/release_manager)

## Personnalisation rapide
- Modifie les données dans `app.js` → `demo.data`.
- Ajuste le thème dans `styles.css` (variables `:root`).

## Notes
Cette démo est conçue pour être utilisée en présentation d’équipe afin d’expliquer
la valeur opérationnelle du module (traçabilité et gouvernance des programmes AV).
