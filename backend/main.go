package main

import (
	"encoding/json"
	"log"
	"net/http"
	"strconv"
)

type Quote struct {
	Product  string `json:"product"`
	Quantity int    `json:"quantity"`
	Total    int    `json:"total_rub"`
}

// Белая бухта стоит 190 рублей, скидка в каталоге составляет 10%.
func postcardQuote(quantity int) Quote {
	return Quote{"Белая бухта", quantity, quantity * 190 * 90 / 100}
}

func handleQuote(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", "GET")
		http.Error(w, "Используйте GET", http.StatusMethodNotAllowed)
		return
	}
	quantity, err := strconv.Atoi(r.URL.Query().Get("quantity"))
	if err != nil || quantity < 1 || quantity > 1000 {
		http.Error(w, "Укажите целое количество от 1 до 1000", http.StatusBadRequest)
		return
	}
	quote := postcardQuote(quantity)
	log.Printf("%s: %d шт., итого %d руб.", quote.Product, quantity, quote.Total)
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	json.NewEncoder(w).Encode(quote)
}

func main() {
	example := postcardQuote(2)
	log.Printf("Пример заказа: %s, %d шт., итого %d руб.", example.Product, example.Quantity, example.Total)
	http.HandleFunc("/api/quote", handleQuote)
	log.Print("Проверить расчёт: http://127.0.0.1:8080/api/quote?quantity=2")
	log.Fatal(http.ListenAndServe("127.0.0.1:8080", nil))
}
