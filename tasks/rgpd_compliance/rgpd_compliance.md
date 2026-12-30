# Mise en conformité RGPD des données utilisateurs

## Objectif

Réduire les principaux risques RGPD liés à la gestion des comptes, des
collections personnelles, des partages, des images, des emails et des journaux
techniques de CloudCollectionApp.

Cette tâche constitue un périmètre de développement technique. Les mentions
légales, les bases légales retenues et les durées de conservation devront être
validées par le responsable du traitement, un juriste ou un DPO avant la mise
en production.

## Constat initial

L'application traite notamment les informations suivantes :

- adresse email et pseudonyme du compte ;
- mot de passe sous forme de hash ;
- collection personnelle, informations d'achat, régions et descriptions ;
- partages de collection et libellés de destinataires ;
- images proposées et identifiant de leur auteur ;
- demandes de feedback et notifications email ;
- éventuelles données présentes dans les journaux d'application ou du serveur.

Le nettoyage des métadonnées privées des images est déjà prévu avant leur
stockage. Il ne couvre toutefois pas les autres obligations relatives aux
données personnelles.

## Périmètre fonctionnel

### 1. Page Confidentialité

Créer une page publique `/confidentialite`, accessible depuis le pied de page
et les écrans d'inscription, contenant au minimum :

- identité et coordonnées du responsable du traitement ;
- finalités et bases légales, traitement par traitement ;
- catégories de données collectées ;
- caractère obligatoire ou facultatif des données ;
- destinataires et catégories de sous-traitants ;
- hébergement et éventuels transferts hors UE ;
- durées ou critères de conservation ;
- droits des personnes et procédure de demande ;
- coordonnées de contact pour les demandes RGPD ;
- droit d'introduire une réclamation auprès de la CNIL ;
- informations sur les cookies et autres traceurs.

Le contenu doit rester lisible, non technique et cohérent avec les traitements
réellement implémentés. Aucune base légale ou durée ne doit être inventée par
le codeur : elles doivent être fournies ou validées avant publication.

### 2. Gestion du compte utilisateur

Ajouter un espace permettant à l'utilisateur authentifié :

- de consulter les données personnelles principales conservées ;
- de modifier son pseudonyme et, si prévu, son adresse email ;
- de demander un export de ses données dans un format structuré ;
- de supprimer son compte après confirmation forte ;
- de voir clairement les conséquences de la suppression.

La suppression doit traiter les données personnelles du compte, les données de
collection, les fichiers d'import, les images en attente et les partages. Les
données devant être conservées pour une obligation légale ou la défense de
droits doivent être isolées, limitées et documentées au lieu d'être supprimées
aveuglément.

### 3. Exercice des droits par l'administrateur

Prévoir un endpoint ou une boîte fonctionnelle sécurisée pour enregistrer et
suivre les demandes d'accès, rectification, suppression, limitation,
opposition et portabilité lorsqu'elles ne sont pas entièrement automatisées.

Le traitement doit :

- vérifier raisonnablement l'identité du demandeur ;
- journaliser la demande sans stocker de données inutiles ;
- permettre une réponse dans le délai légal d'un mois ;
- conserver la preuve de la réponse et de la décision ;
- éviter d'exposer les données d'un autre utilisateur.

### 4. Durées de conservation configurées

Définir, documenter et appliquer des durées pour au moins :

- comptes non vérifiés ;
- comptes inactifs ;
- comptes supprimés ;
- fichiers temporaires d'import ;
- images refusées ou supprimées ;
- images en attente de validation ;
- journaux techniques et journaux de sécurité ;
- tokens de vérification et sessions ;
- emails et demandes de feedback.

Les valeurs doivent être configurables lorsque cela est pertinent, avoir une
valeur par défaut documentée et être appliquées par un nettoyage planifié ou
un mécanisme équivalent. Les durées validées doivent être reprises dans la
page Confidentialité et la documentation de déploiement.

### 5. Minimisation et sécurité

- Ne jamais écrire de mot de passe, token, secret ou contenu de collection
  sensible dans les logs.
- Vérifier que les emails, les tokens JWT et les URLs de partage ne contiennent
  pas plus d'informations personnelles que nécessaire.
- Réduire les données personnelles présentes dans les emails administrateurs.
- Ajouter une limitation des tentatives de connexion et une protection contre
  l'énumération des comptes.
- Vérifier l'expiration, la révocation et le stockage des sessions côté client.
- Vérifier les permissions sur les exports, fichiers importés, images et
  sauvegardes.
- Documenter le chiffrement en transit, le chiffrement au repos lorsque
  disponible, la gestion des secrets et la restauration des sauvegardes.

### 6. Sous-traitants, transferts et incidents

Ajouter une documentation opérationnelle recensant l'hébergeur, le fournisseur
SMTP, GitHub et tout autre service externe traitant des données personnelles.
Pour chaque service, préciser le rôle, les données accessibles, le lieu de
traitement, les transferts hors UE et l'existence d'un accord de sous-traitance
RGPD.

Documenter également une procédure de violation de données : détection,
qualification, conservation des preuves, notification éventuelle à la CNIL
dans les délais requis et information des personnes concernées lorsque le
risque est élevé.

### 7. Cookies et traceurs

Inventorier les cookies, le stockage local et les traceurs utilisés par
l'application. Conserver uniquement les éléments nécessaires au service sans
consentement ; ajouter un recueil et un retrait du consentement pour les
traceurs qui le nécessitent.

## Critères d'acceptation

- Une page Confidentialité publique est accessible depuis l'inscription et le
  pied de page.
- Les traitements, destinataires, droits et durées publiés correspondent à une
  validation fonctionnelle et juridique fournie au projet.
- Un utilisateur peut demander l'accès et l'export de ses données.
- Un utilisateur peut supprimer son compte et les données associées selon la
  politique validée.
- Les partages, images, imports temporaires et fichiers associés sont traités
  par l'export et la suppression.
- Les demandes RGPD sont protégées contre l'accès à un autre compte et sont
  traçables sans fuite de données.
- Les nettoyages de rétention sont testés et idempotents.
- Les logs et emails ne contiennent pas de secrets ou de données personnelles
  non nécessaires.
- Les sous-traitants et transferts sont documentés.
- Les cookies et traceurs sont inventoriés et conformes à la politique retenue.
- Les tests backend et frontend sont ajoutés ou mis à jour.
- La documentation backend, frontend, authentification, déploiement et base de
  données est mise à jour lorsque le périmètre concerné est modifié.
- Les images Docker sont reconstruites et les contrôles CI passent.

## Découpage recommandé

1. Valider les bases légales, les durées, les responsables et les sous-traitants.
2. Créer la page Confidentialité et les points d'accès associés.
3. Implémenter l'export et la suppression de compte.
4. Implémenter le traitement des demandes de droits côté administration.
5. Ajouter les politiques de rétention et les nettoyages planifiés.
6. Renforcer les logs, sessions, exports, emails et contrôles d'accès.
7. Documenter les sous-traitants, les transferts et les incidents.
8. Auditer les cookies et traceurs, puis effectuer la validation finale.

## Validation attendue avant développement

Le responsable du projet doit fournir ou confirmer :

- le nom et les coordonnées du responsable du traitement ;
- l'adresse de contact RGPD ;
- les bases légales de chaque traitement ;
- les durées de conservation par catégorie ;
- les sous-traitants utilisés et leurs pays de traitement ;
- la stratégie de conservation légale après suppression ;
- les règles de suppression des sauvegardes ;
- l'âge minimal des utilisateurs et le traitement éventuel des mineurs.

