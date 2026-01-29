package routes

import "net/http"

// GET /shooting-game
func shootingGameGET(w http.ResponseWriter, r *http.Request) {
	render(w, r, "shooting-game", nil, "Shooting Game")
}
