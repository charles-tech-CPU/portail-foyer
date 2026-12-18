"""
Applications surveillees : c'est le seul fichier a modifier pour en ajouter une.

Cle    : `id` de la tuile dans frontend/src/config.js (c'est ce qui relie l'etat a la tuile).
Valeur : adresse interne au reseau Docker, http://<service docker-compose>:<port interne><chemin>.

Toute reponse HTTP, meme 404, compte comme "en ligne". Preferer malgre tout un chemin qui existe et
qui coute peu : plusieurs backends ecrivent un avertissement dans leur journal a chaque 404.
"""

SERVICES: dict[str, str] = {
    "lol": "http://lol-backend:8080/api/transfers/seasons",
    "football": "http://foot-backend:8081/api/palmares/scopes",
    "tennis": "http://tennis-backend:8082/api/team-ties/seasons?competition=DAVIS_CUP",
    "budget": "http://budget-backend:8083/",
    "calendrier": "http://calendrier-backend:8084/api/categories",
    "frigo": "http://recettes-backend:8085/",
    "camera": "http://camera-backend:8086/",
    # Pas encore de tuile sur le portail. Port 8087 a confirmer dans le docker-compose du serveur.
    "lolmanager": "http://lolmanager-backend:8087/",
    "assistant": "http://assistant-foyer-backend:8088/api/health",
    # Plan d'un lieu du jeu, garde en memoire : aucune requete en base.
    "pokemon": "http://pokemon-backend:8091/api/maps/clairmousse",
}
