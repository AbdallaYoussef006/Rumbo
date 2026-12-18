/**
 * pages/cart.js — the cart page (cart.html)
 *   Step 1 Cart:      lines grouped by city (guests, date, save for later, remove), promo code, totals
 *   Step 2 Details:   name + email, order recap, place order
 *   Step 3 Confirmed: ticket-style confirmation, past orders
 *   + "You might also like" cards, saved-for-later list, undo snackbar, phone checkout bar
 * Cart logic (prices, promos, checkout rules) lives in js/features/cart.js — this file only draws it.
 */
App.start(() => {
  const { $, esc, money, ICON, params } = App;
  App.renderHeader();
  App.renderFooter();

  /* ---------------- Texts (14 languages, English is the fallback) ---------------- */
  const TX = {
    en: { title: 'Your cart', guest1: '1 guest', guestN: '{n} guests', stepCart: 'Cart', stepDetails: 'Details', stepDone: 'Confirmed',
      guests: 'Guests', perGroup: 'Per group', date: 'Date', pickDate: 'Pick a date', needDate: 'Pick a date to continue',
      perGuest: '{p} per guest', flat: 'Flat price for the group', youSave: 'You save {p}', saveLater: 'Save for later', remove: 'Remove',
      unavailable: 'This experience is no longer available', summary: 'Order summary', tickets: 'Tickets ({n})', deals: 'Deals included',
      promo: 'Promo {code}', total: 'Total', havePromo: 'Have a promo code?', promoPh: 'Promo code', apply: 'Apply',
      promoHint: 'Try RUMBO10, WELCOME5 or TRIP20 (orders over {p})', promoOk: 'Code applied: {l}', promoBad: 'That code is not valid',
      promoMin: 'This code needs an order of at least {p}', checkout: 'Check out', keep: 'Keep browsing',
      demo: 'Demo checkout: no payment is taken. Orders are saved in this browser.', fixDates: 'Pick a date for every experience first.',
      emptyCart: 'Empty cart', emptyAsk: 'Remove everything from your cart?', emptyYes: 'Yes, empty it', cancel: 'Cancel',
      removed: 'Removed from your cart.', savedLater: 'Saved for later in My trip.', emptied: 'Your cart was emptied.', undo: 'Undo',
      details: 'Your details', back: 'Back to cart', name: 'Full name', email: 'Email', badName: 'Enter your name', badEmail: 'Enter a valid email',
      placeOrder: 'Place order · {p}', confirmed: 'Booking confirmed', thanks: 'Thanks, {name}! Your booking is saved.', order: 'Order',
      more: 'Find more experiences', viewTrip: 'View My trip', orders: 'Your orders', emptyTitle: 'Your cart is empty',
      emptyText: 'Open any experience and tap Add to cart to start planning.', find: 'Find experiences',
      alsoLike: 'You might also like in {city}', savedTitle: 'Saved for later', move: 'Move to cart' },
    es: { title: 'Tu carrito', guest1: '1 persona', guestN: '{n} personas', stepCart: 'Carrito', stepDetails: 'Datos', stepDone: 'Confirmado',
      guests: 'Personas', perGroup: 'Por grupo', date: 'Fecha', pickDate: 'Elige una fecha', needDate: 'Elige una fecha para continuar',
      perGuest: '{p} por persona', flat: 'Precio fijo por grupo', youSave: 'Ahorras {p}', saveLater: 'Guardar para después', remove: 'Quitar',
      unavailable: 'Esta experiencia ya no está disponible', summary: 'Resumen del pedido', tickets: 'Entradas ({n})', deals: 'Ofertas incluidas',
      promo: 'Código {code}', total: 'Total', havePromo: '¿Tienes un código promocional?', promoPh: 'Código promocional', apply: 'Aplicar',
      promoHint: 'Prueba RUMBO10, WELCOME5 o TRIP20 (pedidos de más de {p})', promoOk: 'Código aplicado: {l}', promoBad: 'Ese código no es válido',
      promoMin: 'Este código necesita un pedido de al menos {p}', checkout: 'Pagar', keep: 'Seguir explorando',
      demo: 'Pago de demostración: no se cobra nada. Los pedidos se guardan en este navegador.', fixDates: 'Primero elige una fecha para cada experiencia.',
      emptyCart: 'Vaciar carrito', emptyAsk: '¿Quitar todo del carrito?', emptyYes: 'Sí, vaciar', cancel: 'Cancelar',
      removed: 'Quitado del carrito.', savedLater: 'Guardado para después en Mi viaje.', emptied: 'Se vació el carrito.', undo: 'Deshacer',
      details: 'Tus datos', back: 'Volver al carrito', name: 'Nombre completo', email: 'Correo electrónico', badName: 'Escribe tu nombre', badEmail: 'Escribe un correo válido',
      placeOrder: 'Confirmar pedido · {p}', confirmed: 'Reserva confirmada', thanks: '¡Gracias, {name}! Tu reserva está guardada.', order: 'Pedido',
      more: 'Buscar más experiencias', viewTrip: 'Ver Mi viaje', orders: 'Tus pedidos', emptyTitle: 'Tu carrito está vacío',
      emptyText: 'Abre cualquier experiencia y toca Añadir al carrito para empezar.', find: 'Buscar experiencias',
      alsoLike: 'También te puede gustar en {city}', savedTitle: 'Guardado para después', move: 'Mover al carrito' },
    fr: { title: 'Votre panier', guest1: '1 personne', guestN: '{n} personnes', stepCart: 'Panier', stepDetails: 'Coordonnées', stepDone: 'Confirmé',
      guests: 'Personnes', perGroup: 'Par groupe', date: 'Date', pickDate: 'Choisir une date', needDate: 'Choisissez une date pour continuer',
      perGuest: '{p} par personne', flat: 'Prix fixe pour le groupe', youSave: 'Vous économisez {p}', saveLater: 'Garder pour plus tard', remove: 'Retirer',
      unavailable: 'Cette expérience n’est plus disponible', summary: 'Récapitulatif', tickets: 'Billets ({n})', deals: 'Réductions incluses',
      promo: 'Code {code}', total: 'Total', havePromo: 'Vous avez un code promo ?', promoPh: 'Code promo', apply: 'Appliquer',
      promoHint: 'Essayez RUMBO10, WELCOME5 ou TRIP20 (commandes de plus de {p})', promoOk: 'Code appliqué : {l}', promoBad: 'Ce code n’est pas valide',
      promoMin: 'Ce code demande une commande d’au moins {p}', checkout: 'Commander', keep: 'Continuer à explorer',
      demo: 'Paiement de démonstration : rien n’est débité. Les commandes sont enregistrées dans ce navigateur.', fixDates: 'Choisissez d’abord une date pour chaque expérience.',
      emptyCart: 'Vider le panier', emptyAsk: 'Tout retirer du panier ?', emptyYes: 'Oui, vider', cancel: 'Annuler',
      removed: 'Retiré du panier.', savedLater: 'Gardé pour plus tard dans Mon voyage.', emptied: 'Le panier a été vidé.', undo: 'Annuler l’action',
      details: 'Vos coordonnées', back: 'Retour au panier', name: 'Nom complet', email: 'E-mail', badName: 'Saisissez votre nom', badEmail: 'Saisissez un e-mail valide',
      placeOrder: 'Valider la commande · {p}', confirmed: 'Réservation confirmée', thanks: 'Merci, {name} ! Votre réservation est enregistrée.', order: 'Commande',
      more: 'Trouver d’autres expériences', viewTrip: 'Voir Mon voyage', orders: 'Vos commandes', emptyTitle: 'Votre panier est vide',
      emptyText: 'Ouvrez une expérience et touchez Ajouter au panier pour commencer.', find: 'Trouver des expériences',
      alsoLike: 'Vous aimerez peut-être aussi à {city}', savedTitle: 'Gardé pour plus tard', move: 'Mettre au panier' },
    it: { title: 'Il tuo carrello', guest1: '1 persona', guestN: '{n} persone', stepCart: 'Carrello', stepDetails: 'Dati', stepDone: 'Confermato',
      guests: 'Persone', perGroup: 'Per gruppo', date: 'Data', pickDate: 'Scegli una data', needDate: 'Scegli una data per continuare',
      perGuest: '{p} a persona', flat: 'Prezzo fisso per il gruppo', youSave: 'Risparmi {p}', saveLater: 'Salva per dopo', remove: 'Rimuovi',
      unavailable: 'Questa esperienza non è più disponibile', summary: 'Riepilogo ordine', tickets: 'Biglietti ({n})', deals: 'Offerte incluse',
      promo: 'Codice {code}', total: 'Totale', havePromo: 'Hai un codice promo?', promoPh: 'Codice promo', apply: 'Applica',
      promoHint: 'Prova RUMBO10, WELCOME5 o TRIP20 (ordini oltre {p})', promoOk: 'Codice applicato: {l}', promoBad: 'Codice non valido',
      promoMin: 'Questo codice richiede un ordine di almeno {p}', checkout: 'Vai al pagamento', keep: 'Continua a esplorare',
      demo: 'Pagamento dimostrativo: non viene addebitato nulla. Gli ordini sono salvati in questo browser.', fixDates: 'Prima scegli una data per ogni esperienza.',
      emptyCart: 'Svuota carrello', emptyAsk: 'Rimuovere tutto dal carrello?', emptyYes: 'Sì, svuota', cancel: 'Annulla',
      removed: 'Rimosso dal carrello.', savedLater: 'Salvato per dopo in Il mio viaggio.', emptied: 'Il carrello è stato svuotato.', undo: 'Annulla',
      details: 'I tuoi dati', back: 'Torna al carrello', name: 'Nome e cognome', email: 'Email', badName: 'Inserisci il tuo nome', badEmail: 'Inserisci un’email valida',
      placeOrder: 'Conferma ordine · {p}', confirmed: 'Prenotazione confermata', thanks: 'Grazie, {name}! La tua prenotazione è salvata.', order: 'Ordine',
      more: 'Trova altre esperienze', viewTrip: 'Vedi Il mio viaggio', orders: 'I tuoi ordini', emptyTitle: 'Il carrello è vuoto',
      emptyText: 'Apri un’esperienza e tocca Aggiungi al carrello per iniziare.', find: 'Trova esperienze',
      alsoLike: 'Potrebbe piacerti anche a {city}', savedTitle: 'Salvati per dopo', move: 'Sposta nel carrello' },
    de: { title: 'Dein Warenkorb', guest1: '1 Person', guestN: '{n} Personen', stepCart: 'Warenkorb', stepDetails: 'Angaben', stepDone: 'Bestätigt',
      guests: 'Personen', perGroup: 'Pro Gruppe', date: 'Datum', pickDate: 'Datum wählen', needDate: 'Wähle ein Datum, um fortzufahren',
      perGuest: '{p} pro Person', flat: 'Festpreis für die Gruppe', youSave: 'Du sparst {p}', saveLater: 'Für später merken', remove: 'Entfernen',
      unavailable: 'Dieses Erlebnis ist nicht mehr verfügbar', summary: 'Bestellübersicht', tickets: 'Tickets ({n})', deals: 'Rabatte enthalten',
      promo: 'Code {code}', total: 'Gesamt', havePromo: 'Hast du einen Gutscheincode?', promoPh: 'Gutscheincode', apply: 'Einlösen',
      promoHint: 'Probiere RUMBO10, WELCOME5 oder TRIP20 (Bestellungen über {p})', promoOk: 'Code eingelöst: {l}', promoBad: 'Dieser Code ist ungültig',
      promoMin: 'Dieser Code gilt ab einem Bestellwert von {p}', checkout: 'Zur Kasse', keep: 'Weiter stöbern',
      demo: 'Demo-Kasse: Es wird nichts abgebucht. Bestellungen werden in diesem Browser gespeichert.', fixDates: 'Wähle zuerst für jedes Erlebnis ein Datum.',
      emptyCart: 'Warenkorb leeren', emptyAsk: 'Alles aus dem Warenkorb entfernen?', emptyYes: 'Ja, leeren', cancel: 'Abbrechen',
      removed: 'Aus dem Warenkorb entfernt.', savedLater: 'Für später in Meine Reise gemerkt.', emptied: 'Der Warenkorb wurde geleert.', undo: 'Rückgängig',
      details: 'Deine Angaben', back: 'Zurück zum Warenkorb', name: 'Vollständiger Name', email: 'E-Mail', badName: 'Gib deinen Namen ein', badEmail: 'Gib eine gültige E-Mail ein',
      placeOrder: 'Bestellen · {p}', confirmed: 'Buchung bestätigt', thanks: 'Danke, {name}! Deine Buchung ist gespeichert.', order: 'Bestellung',
      more: 'Weitere Erlebnisse finden', viewTrip: 'Meine Reise ansehen', orders: 'Deine Bestellungen', emptyTitle: 'Dein Warenkorb ist leer',
      emptyText: 'Öffne ein Erlebnis und tippe auf In den Warenkorb, um zu starten.', find: 'Erlebnisse finden',
      alsoLike: 'Das könnte dir in {city} auch gefallen', savedTitle: 'Für später gemerkt', move: 'In den Warenkorb' },
    pt: { title: 'Seu carrinho', guest1: '1 pessoa', guestN: '{n} pessoas', stepCart: 'Carrinho', stepDetails: 'Dados', stepDone: 'Confirmado',
      guests: 'Pessoas', perGroup: 'Por grupo', date: 'Data', pickDate: 'Escolha uma data', needDate: 'Escolha uma data para continuar',
      perGuest: '{p} por pessoa', flat: 'Preço fixo para o grupo', youSave: 'Você economiza {p}', saveLater: 'Salvar para depois', remove: 'Remover',
      unavailable: 'Esta experiência não está mais disponível', summary: 'Resumo do pedido', tickets: 'Ingressos ({n})', deals: 'Descontos incluídos',
      promo: 'Cupom {code}', total: 'Total', havePromo: 'Tem um cupom?', promoPh: 'Cupom', apply: 'Aplicar',
      promoHint: 'Experimente RUMBO10, WELCOME5 ou TRIP20 (pedidos acima de {p})', promoOk: 'Cupom aplicado: {l}', promoBad: 'Este cupom não é válido',
      promoMin: 'Este cupom exige um pedido de pelo menos {p}', checkout: 'Finalizar compra', keep: 'Continuar explorando',
      demo: 'Pagamento de demonstração: nada é cobrado. Os pedidos ficam salvos neste navegador.', fixDates: 'Escolha primeiro uma data para cada experiência.',
      emptyCart: 'Esvaziar carrinho', emptyAsk: 'Remover tudo do carrinho?', emptyYes: 'Sim, esvaziar', cancel: 'Cancelar',
      removed: 'Removido do carrinho.', savedLater: 'Salvo para depois em Minha viagem.', emptied: 'O carrinho foi esvaziado.', undo: 'Desfazer',
      details: 'Seus dados', back: 'Voltar ao carrinho', name: 'Nome completo', email: 'E-mail', badName: 'Digite seu nome', badEmail: 'Digite um e-mail válido',
      placeOrder: 'Fazer pedido · {p}', confirmed: 'Reserva confirmada', thanks: 'Obrigado, {name}! Sua reserva está salva.', order: 'Pedido',
      more: 'Encontrar mais experiências', viewTrip: 'Ver Minha viagem', orders: 'Seus pedidos', emptyTitle: 'Seu carrinho está vazio',
      emptyText: 'Abra qualquer experiência e toque em Adicionar ao carrinho para começar.', find: 'Encontrar experiências',
      alsoLike: 'Você também pode gostar em {city}', savedTitle: 'Salvos para depois', move: 'Mover para o carrinho' },
    nl: { title: 'Je winkelwagen', guest1: '1 persoon', guestN: '{n} personen', stepCart: 'Winkelwagen', stepDetails: 'Gegevens', stepDone: 'Bevestigd',
      guests: 'Personen', perGroup: 'Per groep', date: 'Datum', pickDate: 'Kies een datum', needDate: 'Kies een datum om verder te gaan',
      perGuest: '{p} per persoon', flat: 'Vaste prijs voor de groep', youSave: 'Je bespaart {p}', saveLater: 'Bewaren voor later', remove: 'Verwijderen',
      unavailable: 'Deze ervaring is niet meer beschikbaar', summary: 'Overzicht', tickets: 'Tickets ({n})', deals: 'Kortingen inbegrepen',
      promo: 'Code {code}', total: 'Totaal', havePromo: 'Heb je een kortingscode?', promoPh: 'Kortingscode', apply: 'Toepassen',
      promoHint: 'Probeer RUMBO10, WELCOME5 of TRIP20 (bestellingen boven {p})', promoOk: 'Code toegepast: {l}', promoBad: 'Deze code is niet geldig',
      promoMin: 'Deze code geldt vanaf een bestelling van {p}', checkout: 'Afrekenen', keep: 'Verder kijken',
      demo: 'Demo-afrekenen: er wordt niets betaald. Bestellingen worden in deze browser bewaard.', fixDates: 'Kies eerst een datum voor elke ervaring.',
      emptyCart: 'Winkelwagen legen', emptyAsk: 'Alles uit je winkelwagen verwijderen?', emptyYes: 'Ja, legen', cancel: 'Annuleren',
      removed: 'Uit je winkelwagen verwijderd.', savedLater: 'Bewaard voor later in Mijn reis.', emptied: 'Je winkelwagen is geleegd.', undo: 'Ongedaan maken',
      details: 'Je gegevens', back: 'Terug naar winkelwagen', name: 'Volledige naam', email: 'E-mail', badName: 'Vul je naam in', badEmail: 'Vul een geldig e-mailadres in',
      placeOrder: 'Bestellen · {p}', confirmed: 'Boeking bevestigd', thanks: 'Bedankt, {name}! Je boeking is opgeslagen.', order: 'Bestelling',
      more: 'Meer ervaringen vinden', viewTrip: 'Bekijk Mijn reis', orders: 'Je bestellingen', emptyTitle: 'Je winkelwagen is leeg',
      emptyText: 'Open een ervaring en tik op In winkelwagen om te beginnen.', find: 'Ervaringen vinden',
      alsoLike: 'Misschien ook leuk in {city}', savedTitle: 'Bewaard voor later', move: 'Naar winkelwagen' },
    pl: { title: 'Twój koszyk', guest1: '1 osoba', guestN: 'Osoby: {n}', stepCart: 'Koszyk', stepDetails: 'Dane', stepDone: 'Potwierdzone',
      guests: 'Osoby', perGroup: 'Za grupę', date: 'Data', pickDate: 'Wybierz datę', needDate: 'Wybierz datę, aby kontynuować',
      perGuest: '{p} za osobę', flat: 'Stała cena za grupę', youSave: 'Oszczędzasz {p}', saveLater: 'Zapisz na później', remove: 'Usuń',
      unavailable: 'To doświadczenie nie jest już dostępne', summary: 'Podsumowanie', tickets: 'Bilety ({n})', deals: 'Zniżki wliczone',
      promo: 'Kod {code}', total: 'Razem', havePromo: 'Masz kod rabatowy?', promoPh: 'Kod rabatowy', apply: 'Zastosuj',
      promoHint: 'Wypróbuj RUMBO10, WELCOME5 lub TRIP20 (zamówienia powyżej {p})', promoOk: 'Kod zastosowany: {l}', promoBad: 'Ten kod jest nieprawidłowy',
      promoMin: 'Ten kod wymaga zamówienia za co najmniej {p}', checkout: 'Do kasy', keep: 'Przeglądaj dalej',
      demo: 'Kasa demonstracyjna: nic nie jest pobierane. Zamówienia są zapisywane w tej przeglądarce.', fixDates: 'Najpierw wybierz datę dla każdego doświadczenia.',
      emptyCart: 'Opróżnij koszyk', emptyAsk: 'Usunąć wszystko z koszyka?', emptyYes: 'Tak, opróżnij', cancel: 'Anuluj',
      removed: 'Usunięto z koszyka.', savedLater: 'Zapisano na później w Mojej podróży.', emptied: 'Koszyk został opróżniony.', undo: 'Cofnij',
      details: 'Twoje dane', back: 'Wróć do koszyka', name: 'Imię i nazwisko', email: 'E-mail', badName: 'Wpisz swoje imię', badEmail: 'Wpisz poprawny e-mail',
      placeOrder: 'Złóż zamówienie · {p}', confirmed: 'Rezerwacja potwierdzona', thanks: 'Dziękujemy, {name}! Twoja rezerwacja jest zapisana.', order: 'Zamówienie',
      more: 'Znajdź więcej doświadczeń', viewTrip: 'Zobacz Moją podróż', orders: 'Twoje zamówienia', emptyTitle: 'Twój koszyk jest pusty',
      emptyText: 'Otwórz dowolne doświadczenie i dotknij Dodaj do koszyka, aby zacząć.', find: 'Znajdź doświadczenia',
      alsoLike: 'Może ci się też spodobać w {city}', savedTitle: 'Zapisane na później', move: 'Przenieś do koszyka' },
    ru: { title: 'Ваша корзина', guest1: '1 гость', guestN: 'Гостей: {n}', stepCart: 'Корзина', stepDetails: 'Данные', stepDone: 'Подтверждено',
      guests: 'Гости', perGroup: 'За группу', date: 'Дата', pickDate: 'Выберите дату', needDate: 'Выберите дату, чтобы продолжить',
      perGuest: '{p} за человека', flat: 'Фиксированная цена за группу', youSave: 'Экономия {p}', saveLater: 'Отложить', remove: 'Удалить',
      unavailable: 'Это впечатление больше недоступно', summary: 'Ваш заказ', tickets: 'Билеты ({n})', deals: 'Скидки учтены',
      promo: 'Промокод {code}', total: 'Итого', havePromo: 'Есть промокод?', promoPh: 'Промокод', apply: 'Применить',
      promoHint: 'Попробуйте RUMBO10, WELCOME5 или TRIP20 (заказы от {p})', promoOk: 'Промокод применён: {l}', promoBad: 'Этот промокод недействителен',
      promoMin: 'Этот промокод действует для заказов от {p}', checkout: 'Оформить заказ', keep: 'Продолжить поиск',
      demo: 'Демо-оплата: деньги не списываются. Заказы сохраняются в этом браузере.', fixDates: 'Сначала выберите дату для каждого впечатления.',
      emptyCart: 'Очистить корзину', emptyAsk: 'Удалить всё из корзины?', emptyYes: 'Да, очистить', cancel: 'Отмена',
      removed: 'Удалено из корзины.', savedLater: 'Отложено в «Моя поездка».', emptied: 'Корзина очищена.', undo: 'Отменить',
      details: 'Ваши данные', back: 'Назад в корзину', name: 'Полное имя', email: 'Эл. почта', badName: 'Введите имя', badEmail: 'Введите корректный адрес почты',
      placeOrder: 'Оформить · {p}', confirmed: 'Бронирование подтверждено', thanks: 'Спасибо, {name}! Ваше бронирование сохранено.', order: 'Заказ',
      more: 'Найти ещё впечатления', viewTrip: 'Моя поездка', orders: 'Ваши заказы', emptyTitle: 'Ваша корзина пуста',
      emptyText: 'Откройте любое впечатление и нажмите «В корзину», чтобы начать.', find: 'Найти впечатления',
      alsoLike: 'Вам может понравиться в городе {city}', savedTitle: 'Отложенное', move: 'В корзину' },
    tr: { title: 'Sepetiniz', guest1: '1 kişi', guestN: '{n} kişi', stepCart: 'Sepet', stepDetails: 'Bilgiler', stepDone: 'Onaylandı',
      guests: 'Kişi', perGroup: 'Grup başına', date: 'Tarih', pickDate: 'Tarih seçin', needDate: 'Devam etmek için tarih seçin',
      perGuest: 'Kişi başı {p}', flat: 'Grup için sabit fiyat', youSave: '{p} tasarruf', saveLater: 'Sonraya kaydet', remove: 'Kaldır',
      unavailable: 'Bu deneyim artık mevcut değil', summary: 'Sipariş özeti', tickets: 'Biletler ({n})', deals: 'İndirimler dahil',
      promo: 'Kod {code}', total: 'Toplam', havePromo: 'Promosyon kodunuz var mı?', promoPh: 'Promosyon kodu', apply: 'Uygula',
      promoHint: 'RUMBO10, WELCOME5 veya TRIP20 deneyin ({p} üzeri siparişler)', promoOk: 'Kod uygulandı: {l}', promoBad: 'Bu kod geçerli değil',
      promoMin: 'Bu kod en az {p} tutarında sipariş gerektirir', checkout: 'Ödemeye geç', keep: 'Göz atmaya devam et',
      demo: 'Demo ödeme: ücret alınmaz. Siparişler bu tarayıcıda saklanır.', fixDates: 'Önce her deneyim için bir tarih seçin.',
      emptyCart: 'Sepeti boşalt', emptyAsk: 'Sepetteki her şey kaldırılsın mı?', emptyYes: 'Evet, boşalt', cancel: 'Vazgeç',
      removed: 'Sepetten kaldırıldı.', savedLater: 'Gezim bölümüne sonraya kaydedildi.', emptied: 'Sepet boşaltıldı.', undo: 'Geri al',
      details: 'Bilgileriniz', back: 'Sepete dön', name: 'Ad soyad', email: 'E-posta', badName: 'Adınızı girin', badEmail: 'Geçerli bir e-posta girin',
      placeOrder: 'Siparişi ver · {p}', confirmed: 'Rezervasyon onaylandı', thanks: 'Teşekkürler {name}! Rezervasyonunuz kaydedildi.', order: 'Sipariş',
      more: 'Daha fazla deneyim bul', viewTrip: 'Gezimi gör', orders: 'Siparişleriniz', emptyTitle: 'Sepetiniz boş',
      emptyText: 'Başlamak için bir deneyim açın ve Sepete ekle’ye dokunun.', find: 'Deneyim bul',
      alsoLike: '{city} şehrinde bunları da sevebilirsiniz', savedTitle: 'Sonraya kaydedilenler', move: 'Sepete taşı' },
    ro: { title: 'Coșul tău', guest1: '1 persoană', guestN: '{n} persoane', stepCart: 'Coș', stepDetails: 'Date', stepDone: 'Confirmat',
      guests: 'Persoane', perGroup: 'Pe grup', date: 'Data', pickDate: 'Alege o dată', needDate: 'Alege o dată pentru a continua',
      perGuest: '{p} de persoană', flat: 'Preț fix pentru grup', youSave: 'Economisești {p}', saveLater: 'Salvează pentru mai târziu', remove: 'Elimină',
      unavailable: 'Această experiență nu mai este disponibilă', summary: 'Rezumatul comenzii', tickets: 'Bilete ({n})', deals: 'Reduceri incluse',
      promo: 'Cod {code}', total: 'Total', havePromo: 'Ai un cod promoțional?', promoPh: 'Cod promoțional', apply: 'Aplică',
      promoHint: 'Încearcă RUMBO10, WELCOME5 sau TRIP20 (comenzi peste {p})', promoOk: 'Cod aplicat: {l}', promoBad: 'Codul nu este valid',
      promoMin: 'Acest cod necesită o comandă de cel puțin {p}', checkout: 'Finalizează', keep: 'Continuă explorarea',
      demo: 'Plată demonstrativă: nu se încasează nimic. Comenzile sunt salvate în acest browser.', fixDates: 'Alege mai întâi o dată pentru fiecare experiență.',
      emptyCart: 'Golește coșul', emptyAsk: 'Elimini tot din coș?', emptyYes: 'Da, golește', cancel: 'Anulează',
      removed: 'Eliminat din coș.', savedLater: 'Salvat pentru mai târziu în Călătoria mea.', emptied: 'Coșul a fost golit.', undo: 'Anulează acțiunea',
      details: 'Datele tale', back: 'Înapoi la coș', name: 'Nume complet', email: 'E-mail', badName: 'Scrie-ți numele', badEmail: 'Scrie un e-mail valid',
      placeOrder: 'Plasează comanda · {p}', confirmed: 'Rezervare confirmată', thanks: 'Mulțumim, {name}! Rezervarea ta este salvată.', order: 'Comanda',
      more: 'Găsește mai multe experiențe', viewTrip: 'Vezi Călătoria mea', orders: 'Comenzile tale', emptyTitle: 'Coșul tău este gol',
      emptyText: 'Deschide orice experiență și apasă Adaugă în coș pentru a începe.', find: 'Găsește experiențe',
      alsoLike: 'Ți-ar mai putea plăcea în {city}', savedTitle: 'Salvate pentru mai târziu', move: 'Mută în coș' },
    nb: { title: 'Handlekurven din', guest1: '1 person', guestN: '{n} personer', stepCart: 'Handlekurv', stepDetails: 'Detaljer', stepDone: 'Bekreftet',
      guests: 'Personer', perGroup: 'Per gruppe', date: 'Dato', pickDate: 'Velg dato', needDate: 'Velg en dato for å fortsette',
      perGuest: '{p} per person', flat: 'Fast pris for gruppen', youSave: 'Du sparer {p}', saveLater: 'Lagre til senere', remove: 'Fjern',
      unavailable: 'Denne opplevelsen er ikke lenger tilgjengelig', summary: 'Ordresammendrag', tickets: 'Billetter ({n})', deals: 'Rabatter inkludert',
      promo: 'Kode {code}', total: 'Totalt', havePromo: 'Har du en rabattkode?', promoPh: 'Rabattkode', apply: 'Bruk',
      promoHint: 'Prøv RUMBO10, WELCOME5 eller TRIP20 (bestillinger over {p})', promoOk: 'Kode brukt: {l}', promoBad: 'Koden er ikke gyldig',
      promoMin: 'Denne koden krever en bestilling på minst {p}', checkout: 'Til kassen', keep: 'Fortsett å se',
      demo: 'Demokasse: ingenting blir belastet. Bestillinger lagres i denne nettleseren.', fixDates: 'Velg først en dato for hver opplevelse.',
      emptyCart: 'Tøm handlekurven', emptyAsk: 'Fjerne alt fra handlekurven?', emptyYes: 'Ja, tøm', cancel: 'Avbryt',
      removed: 'Fjernet fra handlekurven.', savedLater: 'Lagret til senere i Min reise.', emptied: 'Handlekurven ble tømt.', undo: 'Angre',
      details: 'Dine detaljer', back: 'Tilbake til handlekurven', name: 'Fullt navn', email: 'E-post', badName: 'Skriv inn navnet ditt', badEmail: 'Skriv inn en gyldig e-post',
      placeOrder: 'Bestill · {p}', confirmed: 'Bestilling bekreftet', thanks: 'Takk, {name}! Bestillingen din er lagret.', order: 'Bestilling',
      more: 'Finn flere opplevelser', viewTrip: 'Se Min reise', orders: 'Dine bestillinger', emptyTitle: 'Handlekurven er tom',
      emptyText: 'Åpne en opplevelse og trykk Legg i handlekurven for å starte.', find: 'Finn opplevelser',
      alsoLike: 'Du vil kanskje også like i {city}', savedTitle: 'Lagret til senere', move: 'Flytt til handlekurven' },
    da: { title: 'Din kurv', guest1: '1 person', guestN: '{n} personer', stepCart: 'Kurv', stepDetails: 'Oplysninger', stepDone: 'Bekræftet',
      guests: 'Personer', perGroup: 'Pr. gruppe', date: 'Dato', pickDate: 'Vælg dato', needDate: 'Vælg en dato for at fortsætte',
      perGuest: '{p} pr. person', flat: 'Fast pris for gruppen', youSave: 'Du sparer {p}', saveLater: 'Gem til senere', remove: 'Fjern',
      unavailable: 'Denne oplevelse er ikke længere tilgængelig', summary: 'Ordreoversigt', tickets: 'Billetter ({n})', deals: 'Rabatter inkluderet',
      promo: 'Kode {code}', total: 'I alt', havePromo: 'Har du en rabatkode?', promoPh: 'Rabatkode', apply: 'Anvend',
      promoHint: 'Prøv RUMBO10, WELCOME5 eller TRIP20 (ordrer over {p})', promoOk: 'Kode anvendt: {l}', promoBad: 'Koden er ikke gyldig',
      promoMin: 'Denne kode kræver en ordre på mindst {p}', checkout: 'Til kassen', keep: 'Fortsæt med at kigge',
      demo: 'Demokasse: der trækkes ingen penge. Ordrer gemmes i denne browser.', fixDates: 'Vælg først en dato for hver oplevelse.',
      emptyCart: 'Tøm kurven', emptyAsk: 'Fjern alt fra kurven?', emptyYes: 'Ja, tøm den', cancel: 'Annuller',
      removed: 'Fjernet fra kurven.', savedLater: 'Gemt til senere i Min rejse.', emptied: 'Kurven blev tømt.', undo: 'Fortryd',
      details: 'Dine oplysninger', back: 'Tilbage til kurven', name: 'Fulde navn', email: 'E-mail', badName: 'Skriv dit navn', badEmail: 'Skriv en gyldig e-mail',
      placeOrder: 'Bestil · {p}', confirmed: 'Booking bekræftet', thanks: 'Tak, {name}! Din booking er gemt.', order: 'Ordre',
      more: 'Find flere oplevelser', viewTrip: 'Se Min rejse', orders: 'Dine ordrer', emptyTitle: 'Din kurv er tom',
      emptyText: 'Åbn en oplevelse og tryk Læg i kurv for at komme i gang.', find: 'Find oplevelser',
      alsoLike: 'Du vil måske også kunne lide i {city}', savedTitle: 'Gemt til senere', move: 'Flyt til kurven' },
    sv: { title: 'Din varukorg', guest1: '1 person', guestN: '{n} personer', stepCart: 'Varukorg', stepDetails: 'Uppgifter', stepDone: 'Bekräftad',
      guests: 'Personer', perGroup: 'Per grupp', date: 'Datum', pickDate: 'Välj datum', needDate: 'Välj ett datum för att fortsätta',
      perGuest: '{p} per person', flat: 'Fast pris för gruppen', youSave: 'Du sparar {p}', saveLater: 'Spara till senare', remove: 'Ta bort',
      unavailable: 'Den här upplevelsen finns inte längre', summary: 'Ordersammanfattning', tickets: 'Biljetter ({n})', deals: 'Rabatter inräknade',
      promo: 'Kod {code}', total: 'Totalt', havePromo: 'Har du en rabattkod?', promoPh: 'Rabattkod', apply: 'Använd',
      promoHint: 'Testa RUMBO10, WELCOME5 eller TRIP20 (beställningar över {p})', promoOk: 'Koden används: {l}', promoBad: 'Koden är inte giltig',
      promoMin: 'Koden kräver en beställning på minst {p}', checkout: 'Till kassan', keep: 'Fortsätt titta',
      demo: 'Demokassa: inget dras. Beställningar sparas i den här webbläsaren.', fixDates: 'Välj först ett datum för varje upplevelse.',
      emptyCart: 'Töm varukorgen', emptyAsk: 'Ta bort allt från varukorgen?', emptyYes: 'Ja, töm den', cancel: 'Avbryt',
      removed: 'Borttagen från varukorgen.', savedLater: 'Sparad till senare i Min resa.', emptied: 'Varukorgen har tömts.', undo: 'Ångra',
      details: 'Dina uppgifter', back: 'Tillbaka till varukorgen', name: 'Fullständigt namn', email: 'E-post', badName: 'Skriv ditt namn', badEmail: 'Skriv en giltig e-post',
      placeOrder: 'Beställ · {p}', confirmed: 'Bokning bekräftad', thanks: 'Tack, {name}! Din bokning är sparad.', order: 'Order',
      more: 'Hitta fler upplevelser', viewTrip: 'Visa Min resa', orders: 'Dina beställningar', emptyTitle: 'Din varukorg är tom',
      emptyText: 'Öppna en upplevelse och tryck Lägg i varukorgen för att börja.', find: 'Hitta upplevelser',
      alsoLike: 'Du kanske också gillar i {city}', savedTitle: 'Sparat till senare', move: 'Flytta till varukorgen' },
  };
  /* payment step texts (merged into TX below) */
  const PAY = {
    en: { payment: 'Payment', orCard: 'or pay with card', holder: 'Name on card', cardNo: 'Card number', expiry: 'Expiry', cvv: 'CVV',
      badHolder: 'Enter the name on the card', badCard: 'Check the card number', badExp: 'Check the expiry date', badCvv: 'Check the CVV',
      pay: 'Pay {p}', payWith: 'Pay {p} with {m}', processing: 'Processing…', paidWith: 'Paid with {m}', ending: '{b} ending in {n}',
      walletNote: 'You’ll confirm the payment in {m}.', demoPay: 'Demo payment: nothing is charged and card numbers are never saved.', testCard: 'Test card: 4242 4242 4242 4242 · any future date · any CVV', card: 'Card' },
    es: { payment: 'Pago', orCard: 'o paga con tarjeta', holder: 'Nombre en la tarjeta', cardNo: 'Número de tarjeta', expiry: 'Caducidad', cvv: 'CVV',
      badHolder: 'Escribe el nombre de la tarjeta', badCard: 'Revisa el número de tarjeta', badExp: 'Revisa la fecha de caducidad', badCvv: 'Revisa el CVV',
      pay: 'Pagar {p}', payWith: 'Pagar {p} con {m}', processing: 'Procesando…', paidWith: 'Pagado con {m}', ending: '{b} terminada en {n}',
      walletNote: 'Confirmarás el pago en {m}.', demoPay: 'Pago de demostración: no se cobra nada y nunca se guardan los números de tarjeta.', testCard: 'Tarjeta de prueba: 4242 4242 4242 4242 · cualquier fecha futura · cualquier CVV', card: 'Tarjeta' },
    fr: { payment: 'Paiement', orCard: 'ou payer par carte', holder: 'Nom sur la carte', cardNo: 'Numéro de carte', expiry: 'Expiration', cvv: 'CVV',
      badHolder: 'Saisissez le nom sur la carte', badCard: 'Vérifiez le numéro de carte', badExp: 'Vérifiez la date d’expiration', badCvv: 'Vérifiez le CVV',
      pay: 'Payer {p}', payWith: 'Payer {p} avec {m}', processing: 'Traitement…', paidWith: 'Payé avec {m}', ending: '{b} se terminant par {n}',
      walletNote: 'Vous confirmerez le paiement dans {m}.', demoPay: 'Paiement de démonstration : rien n’est débité et les numéros de carte ne sont jamais enregistrés.', testCard: 'Carte de test : 4242 4242 4242 4242 · toute date future · tout CVV', card: 'Carte' },
    it: { payment: 'Pagamento', orCard: 'o paga con carta', holder: 'Nome sulla carta', cardNo: 'Numero della carta', expiry: 'Scadenza', cvv: 'CVV',
      badHolder: 'Inserisci il nome sulla carta', badCard: 'Controlla il numero della carta', badExp: 'Controlla la scadenza', badCvv: 'Controlla il CVV',
      pay: 'Paga {p}', payWith: 'Paga {p} con {m}', processing: 'Elaborazione…', paidWith: 'Pagato con {m}', ending: '{b} che termina con {n}',
      walletNote: 'Confermerai il pagamento in {m}.', demoPay: 'Pagamento dimostrativo: non viene addebitato nulla e i numeri di carta non vengono mai salvati.', testCard: 'Carta di prova: 4242 4242 4242 4242 · qualsiasi data futura · qualsiasi CVV', card: 'Carta' },
    de: { payment: 'Zahlung', orCard: 'oder mit Karte zahlen', holder: 'Name auf der Karte', cardNo: 'Kartennummer', expiry: 'Ablaufdatum', cvv: 'CVV',
      badHolder: 'Gib den Namen auf der Karte ein', badCard: 'Prüfe die Kartennummer', badExp: 'Prüfe das Ablaufdatum', badCvv: 'Prüfe die CVV',
      pay: '{p} bezahlen', payWith: '{p} mit {m} bezahlen', processing: 'Wird bearbeitet…', paidWith: 'Bezahlt mit {m}', ending: '{b} mit Endziffern {n}',
      walletNote: 'Du bestätigst die Zahlung in {m}.', demoPay: 'Demo-Zahlung: Es wird nichts abgebucht und Kartennummern werden nie gespeichert.', testCard: 'Testkarte: 4242 4242 4242 4242 · beliebiges künftiges Datum · beliebige CVV', card: 'Karte' },
    pt: { payment: 'Pagamento', orCard: 'ou pague com cartão', holder: 'Nome no cartão', cardNo: 'Número do cartão', expiry: 'Validade', cvv: 'CVV',
      badHolder: 'Digite o nome no cartão', badCard: 'Confira o número do cartão', badExp: 'Confira a validade', badCvv: 'Confira o CVV',
      pay: 'Pagar {p}', payWith: 'Pagar {p} com {m}', processing: 'Processando…', paidWith: 'Pago com {m}', ending: '{b} final {n}',
      walletNote: 'Você vai confirmar o pagamento no {m}.', demoPay: 'Pagamento de demonstração: nada é cobrado e os números de cartão nunca são salvos.', testCard: 'Cartão de teste: 4242 4242 4242 4242 · qualquer data futura · qualquer CVV', card: 'Cartão' },
    nl: { payment: 'Betaling', orCard: 'of betaal met kaart', holder: 'Naam op de kaart', cardNo: 'Kaartnummer', expiry: 'Vervaldatum', cvv: 'CVV',
      badHolder: 'Vul de naam op de kaart in', badCard: 'Controleer het kaartnummer', badExp: 'Controleer de vervaldatum', badCvv: 'Controleer de CVV',
      pay: 'Betaal {p}', payWith: 'Betaal {p} met {m}', processing: 'Bezig…', paidWith: 'Betaald met {m}', ending: '{b} eindigend op {n}',
      walletNote: 'Je bevestigt de betaling in {m}.', demoPay: 'Demobetaling: er wordt niets afgeschreven en kaartnummers worden nooit bewaard.', testCard: 'Testkaart: 4242 4242 4242 4242 · elke toekomstige datum · elke CVV', card: 'Kaart' },
    pl: { payment: 'Płatność', orCard: 'lub zapłać kartą', holder: 'Imię i nazwisko na karcie', cardNo: 'Numer karty', expiry: 'Ważność', cvv: 'CVV',
      badHolder: 'Wpisz imię i nazwisko z karty', badCard: 'Sprawdź numer karty', badExp: 'Sprawdź datę ważności', badCvv: 'Sprawdź CVV',
      pay: 'Zapłać {p}', payWith: 'Zapłać {p} przez {m}', processing: 'Przetwarzanie…', paidWith: 'Zapłacono przez {m}', ending: '{b} kończąca się na {n}',
      walletNote: 'Płatność potwierdzisz w {m}.', demoPay: 'Płatność demonstracyjna: nic nie jest pobierane, a numery kart nigdy nie są zapisywane.', testCard: 'Karta testowa: 4242 4242 4242 4242 · dowolna przyszła data · dowolny CVV', card: 'Karta' },
    ru: { payment: 'Оплата', orCard: 'или оплатите картой', holder: 'Имя на карте', cardNo: 'Номер карты', expiry: 'Срок действия', cvv: 'CVV',
      badHolder: 'Введите имя на карте', badCard: 'Проверьте номер карты', badExp: 'Проверьте срок действия', badCvv: 'Проверьте CVV',
      pay: 'Оплатить {p}', payWith: 'Оплатить {p} через {m}', processing: 'Обработка…', paidWith: 'Оплачено через {m}', ending: '{b}, последние цифры {n}',
      walletNote: 'Вы подтвердите оплату в {m}.', demoPay: 'Демо-оплата: деньги не списываются, номера карт никогда не сохраняются.', testCard: 'Тестовая карта: 4242 4242 4242 4242 · любая будущая дата · любой CVV', card: 'Карта' },
    tr: { payment: 'Ödeme', orCard: 'veya kartla öde', holder: 'Kart üzerindeki ad', cardNo: 'Kart numarası', expiry: 'Son kullanma', cvv: 'CVV',
      badHolder: 'Kart üzerindeki adı girin', badCard: 'Kart numarasını kontrol edin', badExp: 'Son kullanma tarihini kontrol edin', badCvv: 'CVV’yi kontrol edin',
      pay: '{p} öde', payWith: '{m} ile {p} öde', processing: 'İşleniyor…', paidWith: '{m} ile ödendi', ending: 'Sonu {n} olan {b}',
      walletNote: 'Ödemeyi {m} içinde onaylayacaksınız.', demoPay: 'Demo ödeme: ücret alınmaz ve kart numaraları asla kaydedilmez.', testCard: 'Test kartı: 4242 4242 4242 4242 · ileri bir tarih · herhangi bir CVV', card: 'Kart' },
    ro: { payment: 'Plată', orCard: 'sau plătește cu cardul', holder: 'Numele de pe card', cardNo: 'Numărul cardului', expiry: 'Expirare', cvv: 'CVV',
      badHolder: 'Scrie numele de pe card', badCard: 'Verifică numărul cardului', badExp: 'Verifică data expirării', badCvv: 'Verifică CVV-ul',
      pay: 'Plătește {p}', payWith: 'Plătește {p} cu {m}', processing: 'Se procesează…', paidWith: 'Plătit cu {m}', ending: '{b} care se termină în {n}',
      walletNote: 'Vei confirma plata în {m}.', demoPay: 'Plată demonstrativă: nu se încasează nimic, iar numerele cardurilor nu sunt salvate niciodată.', testCard: 'Card de test: 4242 4242 4242 4242 · orice dată viitoare · orice CVV', card: 'Card' },
    nb: { payment: 'Betaling', orCard: 'eller betal med kort', holder: 'Navn på kortet', cardNo: 'Kortnummer', expiry: 'Utløpsdato', cvv: 'CVV',
      badHolder: 'Skriv inn navnet på kortet', badCard: 'Sjekk kortnummeret', badExp: 'Sjekk utløpsdatoen', badCvv: 'Sjekk CVV',
      pay: 'Betal {p}', payWith: 'Betal {p} med {m}', processing: 'Behandler…', paidWith: 'Betalt med {m}', ending: '{b} som slutter på {n}',
      walletNote: 'Du bekrefter betalingen i {m}.', demoPay: 'Demobetaling: ingenting blir belastet, og kortnumre lagres aldri.', testCard: 'Testkort: 4242 4242 4242 4242 · en fremtidig dato · hvilken som helst CVV', card: 'Kort' },
    da: { payment: 'Betaling', orCard: 'eller betal med kort', holder: 'Navn på kortet', cardNo: 'Kortnummer', expiry: 'Udløbsdato', cvv: 'CVV',
      badHolder: 'Skriv navnet på kortet', badCard: 'Tjek kortnummeret', badExp: 'Tjek udløbsdatoen', badCvv: 'Tjek CVV',
      pay: 'Betal {p}', payWith: 'Betal {p} med {m}', processing: 'Behandler…', paidWith: 'Betalt med {m}', ending: '{b} der ender på {n}',
      walletNote: 'Du bekræfter betalingen i {m}.', demoPay: 'Demobetaling: der trækkes ingen penge, og kortnumre gemmes aldrig.', testCard: 'Testkort: 4242 4242 4242 4242 · en fremtidig dato · enhver CVV', card: 'Kort' },
    sv: { payment: 'Betalning', orCard: 'eller betala med kort', holder: 'Namn på kortet', cardNo: 'Kortnummer', expiry: 'Utgångsdatum', cvv: 'CVV',
      badHolder: 'Skriv namnet på kortet', badCard: 'Kontrollera kortnumret', badExp: 'Kontrollera utgångsdatumet', badCvv: 'Kontrollera CVV',
      pay: 'Betala {p}', payWith: 'Betala {p} med {m}', processing: 'Bearbetar…', paidWith: 'Betalt med {m}', ending: '{b} som slutar på {n}',
      walletNote: 'Du bekräftar betalningen i {m}.', demoPay: 'Demobetalning: inget dras och kortnummer sparas aldrig.', testCard: 'Testkort: 4242 4242 4242 4242 · valfritt framtida datum · valfri CVV', card: 'Kort' },
  };
  Object.keys(PAY).forEach((k) => Object.assign(TX[k], PAY[k]));
  const lang = document.documentElement.lang || 'en';
  const tx = (key, vars = {}) => String((TX[lang] && TX[lang][key]) ?? TX.en[key] ?? key).replace(/\{(\w+)\}/g, (m, v) => (v in vars ? vars[v] : m));
  document.title = `${tx('title')} — Rumbo`;

  const SVG = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    trash: SVG('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>'),
    back: SVG('<path d="M15 18l-6-6 6-6"/>'),
    lock: SVG('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    tag: SVG('<path d="M20.6 13.4L13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    users: SVG('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
    card: SVG('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'),
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>',
  };

  /* ---------------- Page state ---------------- */
  let step = 'cart';           // 'cart' → 'details' → 'done'
  let toast = null;            // snackbar text ("Removed — Undo")
  let toastTimer = null;
  let order = null;            // the order just placed
  let problems = [];           // date problems from Cart.validate()
  let promoMsg = null;
  let promoOpen = false;
  let confirmClear = false;
  const me = () => (window.Accounts ? Accounts.current() : null);
  const form = { name: (me() || {}).name || '', email: (me() || {}).email || '', errors: {} };
  const pay = { method: 'visa', holder: '', number: '', exp: '', cvv: '' };   // card fields live only in this page, never saved
  let paying = false;
  // payment options. Logos: drop the brands' official files in assets/pay/ (visa, mastercard, paypal, googlepay — .png or .svg);
  // until a file is there the button shows the name instead.
  const METHODS = {
    visa: { name: 'Visa', card: true },
    mastercard: { name: 'Mastercard', card: true },
    paypal: { name: 'PayPal' },
    googlepay: { name: 'Google Pay' },
  };
  const OLD_NAMES = { applepay: 'Apple Pay' };   // orders placed before this change
  const isCard = (m) => !!(METHODS[m] && METHODS[m].card);
  const logo = (k) => `<img class="wallet__logo" src="assets/pay/${k}.png" alt="" onerror="if(!this.dataset.t){this.dataset.t=1;this.src='assets/pay/${k}.svg'}else{this.parentNode.classList.add('nologo');this.remove()}">`;
  const digits = (v) => String(v).replace(/\D/g, '');
  const brandOf = (n) => (/^4/.test(n) ? 'Visa' : /^(5[1-5]|2[2-7])/.test(n) ? 'Mastercard' : /^3[47]/.test(n) ? 'Amex' : '');
  const luhn = (n) => { let sum = 0; for (let i = 0; i < n.length; i++) { let d = +n[n.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; } return n.length >= 13 && n.length <= 19 && sum % 10 === 0; };
  const fmtCard = (v) => { const n = digits(v).slice(0, 19); return brandOf(n) === 'Amex' ? n.replace(/^(\d{0,4})(\d{0,6})(\d{0,5}).*/, (m, a, b, c) => [a, b, c].filter(Boolean).join(' ')) : n.replace(/(\d{4})(?=\d)/g, '$1 '); };
  const fmtExp = (v) => { const n = digits(v).slice(0, 4); return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n; };
  const expOk = (v) => { const m = /^(\d{2})\/(\d{2})$/.exec(v); if (!m || +m[1] < 1 || +m[1] > 12) return false; const end = new Date(2000 + +m[2], +m[1], 1); return end > new Date(); };
  const methodName = (o) => (o.payment ? (o.payment.method === 'card' ? tx('ending', { b: o.payment.brand || tx('card'), n: o.payment.last4 }) : (METHODS[o.payment.method] || {}).name || OLD_NAMES[o.payment.method] || o.payment.method) : '');

  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const fmtDate = (iso) => { try { return new Date(iso + 'T12:00:00').toLocaleDateString(lang, { weekday: 'short', day: 'numeric', month: 'short' }); } catch { return iso; } };
  const guests = (n) => (n === 1 ? tx('guest1') : tx('guestN', { n }));
  const exps = (n) => (n === 1 ? App.t('exp1') : App.t('expN', { n }));
  const lineLink = (e) => `experience.html?id=${e.id}&city=${e.cityId}`;

  /* ---------------- Pieces ---------------- */
  function stepsHTML() {
    const order3 = ['cart', 'details', 'done'];
    const at = order3.indexOf(step);
    return `<ol class="ck-steps" aria-label="Checkout steps">${[['cart', 'stepCart'], ['details', 'stepDetails'], ['done', 'stepDone']].map(([k, label], i) =>
      `<li class="${i < at ? 'done' : ''} ${i === at ? 'now' : ''}"><span>${i < at ? ICON.check : i + 1}</span>${tx(label)}</li>`).join('')}</ol>`;
  }

  function headHTML() {
    let sub = '';
    if (step === 'done') sub = tx('thanks', { name: esc(order.customer.name) });
    else if (!Cart.isEmpty()) {
      const t = Cart.totals();
      const cities = Cart.byCity().map((g) => esc(g.city)).join(', ');
      sub = `${exps(t.lines)} · ${guests(t.quantity)} · ${cities}`;
    }
    return `<div class="ck-head"><div><h1>${step === 'done' ? tx('confirmed') : step === 'details' ? tx('details') : tx('title')}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${Cart.isEmpty() && step !== 'done' ? '' : stepsHTML()}</div>`;
  }

  function lineHTML(l) {
    const e = l.experience;
    if (!e) {
      return `<article class="cl glass cl--gone"><div class="cl__body"><h3>${tx('unavailable')}</h3></div>
        <button class="ib" data-act="remove" data-id="${l.id}" title="${tx('remove')}" aria-label="${tx('remove')}">${I.trash}</button></article>`;
    }
    const bad = problems.some((p) => p.id === l.id && /date/.test(p.code));
    const deal = e.price.discountPercent > 0;
    const rating = e.rating ? `<span class="glass-rate">${I.star}<b>${e.rating}</b><small>(${e.reviewCount.toLocaleString()})</small></span>` : '';
    return `
      <article class="cl glass ${bad ? 'cl--bad' : ''}" data-line="${l.id}">
        <a class="cl__img" href="${lineLink(e)}">${App.img(TravelDB.img(e.image, 600), e.name)}
          ${deal ? `<span class="badge badge--deal">${App.t('off', { n: e.price.discountPercent })}</span>` : ''}${rating}</a>
        <div class="cl__body">
          <span class="cl__cat">${esc(e.subcategory || e.category || '')}</span>
          <h3><a href="${lineLink(e)}">${esc(e.name)}</a></h3>
          <div class="cl__tags">
            ${e.locationName ? `<span>${ICON.pin}${esc(e.locationName)}</span>` : ''}
            ${e.freeCancellation ? `<span class="ok">${ICON.check}${App.t('freeCancel')}</span>` : ''}
            ${e.duration && e.duration !== 'Flexible' ? `<span>${esc(e.duration)}</span>` : ''}
          </div>
          <div class="cl__ctl">
            ${l.perGroup ? `<div class="pill"><small>${tx('guests')}</small><b class="pill__v">${tx('perGroup')}</b></div>` : `
            <div class="pill pill--qty"><small>${I.users}${tx('guests')}</small>
              <div class="qty"><button data-act="dec" data-id="${l.id}" aria-label="−" ${l.qty <= 1 ? 'disabled' : ''}>−</button><b>${l.qty}</b><button data-act="inc" data-id="${l.id}" aria-label="+" ${l.qty >= Cart.MAX_QTY ? 'disabled' : ''}>+</button></div></div>`}
            <button type="button" class="pill pill--date ${l.date ? 'set' : 'need'} ${bad ? 'bad' : ''}" data-act="pickdate" data-id="${l.id}" aria-haspopup="dialog">
              <small>${ICON.calendar}${tx('date')}</small><b class="pill__v">${l.date ? fmtDate(l.date) : tx('pickDate')}</b>
              <span class="pill__chev">${ICON.chev}</span>
            </button>
          </div>
          ${bad ? `<p class="cl__err">${tx('needDate')}</p>` : ''}
        </div>
        <div class="cl__price">
          ${l.available ? `
            ${l.savings > 0 ? `<span class="save-chip">${tx('youSave', { p: money(l.savings) })}</span>` : ''}
            ${l.savings > 0 ? `<s>${money(l.original * (l.perGroup ? 1 : l.qty))}</s>` : ''}
            <b>${money(l.total)}</b>
            <small>${l.perGroup ? tx('flat') : tx('perGuest', { p: money(l.unit) })}</small>` : `<b>—</b>`}
          <span class="cl__icons">
            <button class="ib" data-act="later" data-id="${l.id}" title="${tx('saveLater')}" aria-label="${tx('saveLater')}">${ICON.heart}</button>
            <button class="ib ib--danger" data-act="remove" data-id="${l.id}" title="${tx('remove')}" aria-label="${tx('remove')}">${I.trash}</button>
          </span>
        </div>
      </article>`;
  }

  function summaryHTML(t) {
    const promo = t.promo ? Cart.PROMOS[t.promo] : null;
    const rows = `
      <div class="row"><span>${tx('tickets', { n: t.quantity })}</span><span>${money(t.subtotal + t.savings)}</span></div>
      ${t.savings > 0 ? `<div class="row good"><span>${tx('deals')}</span><span>−${money(t.savings)}</span></div>` : ''}
      ${t.discount > 0 ? `<div class="row good"><span>${tx('promo', { code: esc(t.promo) })} · ${esc(promo.label)}</span><span>−${money(t.discount)}</span></div>` : ''}
      <div class="row total"><b>${tx('total')}</b><b>${money(t.total)}</b></div>`;

    if (step === 'details') {
      const err = form.errors;
      return `
        <aside class="ck-side glass">
          <button class="back" data-act="back">${I.back}${tx('back')}</button>
          <label class="fld ${err.name ? 'bad' : ''}"><span>${tx('name')}</span><input id="c-name" autocomplete="name" value="${esc(form.name)}"></label>
          ${err.name ? `<p class="fld__err">${tx('badName')}</p>` : ''}
          <label class="fld ${err.email ? 'bad' : ''}"><span>${tx('email')}</span><input id="c-email" type="email" autocomplete="email" value="${esc(form.email)}"></label>
          ${err.email ? `<p class="fld__err">${tx('badEmail')}</p>` : ''}
          ${paymentHTML()}
          <div class="recap">${Cart.items().filter((l) => l.experience).map((l) => `
            <div><span>${esc(l.experience.name)}<small>${l.date ? fmtDate(l.date) : ''} · ${l.perGroup ? tx('perGroup') : guests(l.qty)}</small></span><b>${money(l.total)}</b></div>`).join('')}</div>
          ${rows}
          <button class="btn btn--big ${paying ? 'is-busy' : ''}" data-act="place" ${paying ? 'disabled' : ''}>${paying ? `<span class="spin"></span>${tx('processing')}`
            : isCard(pay.method) ? tx('pay', { p: money(t.total) }) : tx('payWith', { p: money(t.total), m: METHODS[pay.method].name })}</button>
          <p class="demo">${I.lock}${tx('demoPay')}</p>
        </aside>`;
    }

    const showPromo = promoOpen || t.promo || promoMsg;
    return `
      <aside class="ck-side glass">
        <h2>${tx('summary')}</h2>
        ${rows}
        ${showPromo ? `
          <div class="promo">
            <input id="promo-input" placeholder="${tx('promoPh')}" value="${t.promo ? esc(t.promo) : ''}" ${t.promo ? 'disabled' : ''} aria-label="${tx('promoPh')}">
            ${t.promo ? `<button data-act="unpromo">${tx('remove')}</button>` : `<button data-act="promo">${tx('apply')}</button>`}
          </div>
          ${promoMsg ? `<p class="hint ${promoMsg.ok ? 'ok' : 'err'}">${esc(promoMsg.text)}</p>` : t.promo ? '' : `<p class="hint">${tx('promoHint', { p: money(Cart.PROMOS.TRIP20.minSubtotal, true) })}</p>`}`
        : `<button class="promo-open" data-act="openpromo">${I.tag}${tx('havePromo')}</button>`}
        ${problems.length ? `<div class="problems">${tx('fixDates')}</div>` : ''}
        <button class="btn btn--big" data-act="checkout">${tx('checkout')} · ${money(t.total)}</button>
        ${me() ? '' : `<p class="signnote">${App.t('ckSignNote')}</p>`}
        <a class="keep" href="home.html">${tx('keep')}</a>
        <p class="demo">${I.lock}${tx('demo')}</p>
      </aside>`;
  }

  function paymentHTML() {
    const err = form.errors, n = digits(pay.number), brand = brandOf(n);
    const f = (key, label, input) => `<label class="fld ${err[key] ? 'bad' : ''}"><span>${label}</span>${input}</label>${err[key] ? `<p class="fld__err">${tx('bad' + key[0].toUpperCase() + key.slice(1))}</p>` : ''}`;
    return `
      <div class="payh">${tx('payment')}</div>
      <div class="wallets" role="radiogroup" aria-label="${tx('payment')}">${Object.entries(METHODS).map(([k, w]) => `
        <button type="button" class="wallet ${pay.method === k ? 'on' : ''}" data-act="method" data-m="${k}" role="radio" aria-checked="${pay.method === k}" title="${w.name}">${logo(k)}<span class="wallet__name">${w.name}</span></button>`).join('')}</div>
      ${!isCard(pay.method) ? `
        <p class="walletnote">${tx('walletNote', { m: METHODS[pay.method].name })}</p>` : `
        <div class="paycard">
          ${f('holder', tx('holder'), `<input id="p-holder" autocomplete="off" value="${esc(pay.holder)}" placeholder="${esc(form.name || tx('name'))}">`)}
          ${f('card', tx('cardNo'), `<span class="fld__in"><input id="p-number" inputmode="numeric" autocomplete="off" maxlength="23" value="${esc(pay.number)}" placeholder="0000 0000 0000 0000"><em class="brand ${brand ? 'on' : ''}">${brand || I.card}</em></span>`)}
          <div class="fld2">
            <div>${f('exp', tx('expiry'), `<input id="p-exp" inputmode="numeric" autocomplete="off" maxlength="5" value="${esc(pay.exp)}" placeholder="MM/YY">`)}</div>
            <div>${f('cvv', tx('cvv'), `<input id="p-cvv" inputmode="numeric" autocomplete="off" maxlength="4" value="${esc(pay.cvv)}" placeholder="•••" type="password">`)}</div>
          </div>
          <p class="hint">${tx('testCard')}</p>
        </div>`}`;
  }

  function clearHTML() {
    return confirmClear
      ? `<div class="clear-ask glass"><span>${tx('emptyAsk')}</span><span><button class="btn btn--danger" data-act="clearyes">${tx('emptyYes')}</button><button class="btn btn--ghost" data-act="clearno">${tx('cancel')}</button></span></div>`
      : `<button class="clear-btn" data-act="clear">${I.trash}${tx('emptyCart')}</button>`;
  }

  function savedHTML() {
    const favs = App.fav.all().map((id) => TravelDB.experience(id, App.fav.cityOf(id))).filter((e) => e && !Cart.has(e.id));
    if (!favs.length) return '';
    return `<section class="ck-sec"><h2 class="ck-sec__title">${tx('savedTitle')}</h2><div class="saved">${favs.slice(0, 6).map((e) => `
      <div class="sv glass"><a href="${lineLink(e)}">${App.img(TravelDB.img(e.image, 200), e.name)}</a>
        <div><a class="sv__name" href="${lineLink(e)}">${esc(e.name)}</a><small>${e.price.from == null ? '—' : `${App.t('from')} ${money(e.price.from)}`}</small></div>
        ${e.price.from == null ? '' : `<button class="btn btn--ghost btn--sm" data-act="fromfav" data-id="${e.id}">${tx('move')}</button>`}</div>`).join('')}</div></section>`;
  }

  function suggestHTML(cityId) {
    const city = cityId && TravelDB.city(cityId);
    if (!city) return '';
    const list = TravelDB.experiences({ city: cityId, sort: 'rating' })
      .filter((e) => e.price.from != null && !e.isCombo && (e.reviewCount || 0) >= 50 && !Cart.has(e.id)).slice(0, 4);
    if (!list.length) return '';
    return `<section class="ck-sec"><div class="sec-head"><div><h2>${tx('alsoLike', { city: esc(city.name) })}</h2></div>
      <a class="keep" href="home.html?city=${city.id}#all">${App.t('allIn', { city: esc(city.name) })} →</a></div>
      <div class="grid">${list.map(App.experienceCard).join('')}</div></section>`;
  }

  function ticketHTML(o) {
    return `
      <div class="ticket glass">
        <div class="ticket__top">
          <span class="ticket__ok">${ICON.check}</span>
          <div><h2>${tx('order')} <span class="mono">${esc(o.id)}</span></h2><p>${new Date(o.createdAt).toLocaleDateString(lang, { day: 'numeric', month: 'long', year: 'numeric' })} · ${exps(o.items.length)} · ${guests(o.items.reduce((n, i) => n + (i.perGroup ? 1 : i.qty), 0))}</p></div>
        </div>
        <div class="ticket__cut" aria-hidden="true"></div>
        <ul class="ticket__items">${o.items.map((i) => `
          <li><span><b>${esc(i.name)}</b><small>${i.date ? fmtDate(i.date) : ''} · ${i.perGroup ? tx('perGroup') : guests(i.qty)}</small></span><b>${money(i.total)}</b></li>`).join('')}</ul>
        ${o.totals.discount > 0 ? `<div class="row good"><span>${tx('promo', { code: esc(o.totals.promo) })}</span><span>−${money(o.totals.discount)}</span></div>` : ''}
        <div class="row total"><b>${tx('total')}</b><b>${money(o.totals.total)}</b></div>
        ${o.payment ? `<p class="paidwith">${I.lock}${tx('paidWith', { m: methodName(o) })}</p>` : ''}
        <div class="ticket__btns"><a class="btn" href="home.html${o.items[0] ? `?city=${o.items[0].cityId}` : ''}">${tx('more')}</a><a class="btn btn--ghost" href="bookings.html">${App.t('bookings')}</a></div>
      </div>`;
  }

  // the signed-in account's latest bookings (all of them are on bookings.html)
  function ordersHTML(skipId) {
    const list = (window.Accounts ? Accounts.bookings() : []).filter((o) => o.id !== skipId);
    if (!list.length) return '';
    return `<section class="ck-sec"><div class="sec-head"><div><h2 class="ck-sec__title">${App.t('bookings')}</h2></div><a class="keep" href="bookings.html">${App.t('bkAll')} →</a></div><div class="orders">${list.slice(0, 3).map((o) => `
      <div class="ord glass"><span class="mono">${esc(o.id)}</span>
        <span class="ord__what">${o.items.map((i) => esc(i.name)).join(' · ')}<small>${new Date(o.createdAt).toLocaleDateString(lang)} · ${exps(o.items.length)}</small></span>
        <b>${money(o.totals.total)}</b></div>`).join('')}</div></section>`;
  }

  // city for suggestions when the cart is empty: a saved favourite's city, else the last order's, else Cairo
  function emptyCity() {
    const fav = App.fav.all().map((id) => TravelDB.experience(id, App.fav.cityOf(id))).find(Boolean);
    const last = (window.Accounts ? Accounts.bookings() : [])[0];
    return (fav && fav.cityId) || (last && last.items[0] && last.items[0].cityId) || 'cairo';
  }

  /* ---------------- Draw ---------------- */
  function render() {
    const root = $('#cart');
    if (step === 'done' && order) {
      root.innerHTML = `${headHTML()}${ticketHTML(order)}${suggestHTML(order.items[0] && order.items[0].cityId)}${ordersHTML(order.id)}`;
    } else if (Cart.isEmpty()) {
      step = 'cart';
      root.innerHTML = `${headHTML()}
        <div class="ck-empty glass"><span class="ck-empty__icon">${ICON.cart}</span><h2>${tx('emptyTitle')}</h2><p>${tx('emptyText')}</p>
          <div class="ck-empty__btns"><a class="btn" href="home.html">${tx('find')}</a><a class="btn btn--ghost" href="planner.html">${App.t('planner')}</a></div></div>
        ${savedHTML()}${suggestHTML(emptyCity())}${ordersHTML()}`;
    } else {
      const t = Cart.totals();
      const groups = Cart.byCity();
      root.innerHTML = `${headHTML()}
        <div class="ck-layout">
          <div class="ck-main">
            ${groups.map((g) => `<div class="ck-city"><span>${ICON.pin}${esc(g.city)}</span><b>${money(g.subtotal)}</b></div>${g.items.map(lineHTML).join('')}`).join('')}
            ${step === 'cart' ? clearHTML() : ''}
          </div>
          ${summaryHTML(t)}
        </div>
        ${step === 'cart' ? `${suggestHTML(groups[0] && groups[0].cityId)}${savedHTML()}` : ''}
        ${ordersHTML()}
        ${step === 'cart' ? `<div class="ck-bar glass"><span><small>${tx('total')}</small><b>${money(t.total)}</b></span><button class="btn" data-act="checkout">${tx('checkout')}</button></div>` : ''}`;
    }
    document.body.classList.toggle('has-ck-bar', step === 'cart' && !Cart.isEmpty());
    drawToast();
  }

  function drawToast() {
    const el = $('#toast');
    el.className = toast ? 'snack glass show' : 'snack glass';
    el.innerHTML = toast ? `<span>${esc(toast.text)}</span>${toast.undo ? `<button data-act="undo">${tx('undo')}</button>` : ''}` : '';
    clearTimeout(toastTimer);
    if (toast) toastTimer = setTimeout(() => { toast = null; drawToast(); }, 6000);
  }

  function promoError(r) {
    if (/at least/.test(r.error)) return tx('promoMin', { p: money(Cart.PROMOS.TRIP20.minSubtotal, true) });
    if (/not valid/.test(r.error)) return tx('promoBad');
    return r.error;
  }

  function goCheckout() {
    problems = Cart.validate().filter((p) => p.code !== 'empty');
    if (problems.length) {
      render();
      const first = document.querySelector('.cl--bad');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // bookings belong to an account: sign in first, then come back here and carry on
    if (!me()) { location.href = 'index.html?next=' + encodeURIComponent('cart.html?checkout=1') + '#login'; return; }
    if (!form.name) form.name = me().name;
    if (!form.email) form.email = me().email;
    step = 'details'; render();
    if (window.innerWidth <= 860) $('.ck-side').scrollIntoView({ behavior: 'smooth', block: 'start' });   // phone: the form is under the list
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    const n = $('#c-name'); if (n) n.focus({ preventScroll: true });
  }

  function placeOrder() {
    if (paying) return;
    const n = digits(pay.number), card = isCard(pay.method);
    form.errors = {
      name: !form.name.trim(),
      email: !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim()),
      holder: card && !pay.holder.trim(),
      card: card && !luhn(n),
      exp: card && !expOk(pay.exp),
      cvv: card && !(brandOf(n) === 'Amex' ? /^\d{4}$/ : /^\d{3}$/).test(pay.cvv),
    };
    if (Object.values(form.errors).some(Boolean)) { render(); const b = document.querySelector('.fld.bad input'); if (b) b.focus(); return; }
    paying = true; render();
    setTimeout(() => {                         // demo: pretend the bank answers
      paying = false;
      let placed = null;
      const r = Cart.checkout({ name: form.name, email: form.email, record: (o) => { placed = o; } });
      if (r.ok) {
        const payment = card ? { method: 'card', brand: brandOf(n), last4: n.slice(-4) } : { method: pay.method };   // only the last 4 digits are kept
        order = { ...placed, payment };
        Accounts.addBooking(order);            // saved with the account (data/accounts.json on the server) → My bookings
        Object.assign(pay, { number: '', exp: '', cvv: '' });
        step = 'done'; toast = null; window.scrollTo({ top: 0, behavior: 'smooth' });
      } else { problems = r.problems.filter((p) => /date|missing|price/.test(p.code)); if (problems.length) step = 'cart'; }
      render();
    }, 1300);
  }

  /* ---------------- Events ---------------- */
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const id = Number(el.dataset.id);
    const act = el.dataset.act;
    if (!['promo', 'unpromo', 'openpromo'].includes(act)) promoMsg = null;
    if (act !== 'clear') confirmClear = false;
    switch (act) {
      case 'inc': Cart.increment(id); break;
      case 'dec': Cart.decrement(id); break;
      case 'remove': Cart.remove(id); problems = problems.filter((p) => p.id !== id); toast = { text: tx('removed'), undo: true }; break;
      case 'later': Cart.saveForLater(id); problems = problems.filter((p) => p.id !== id); toast = { text: tx('savedLater'), undo: true }; break;
      case 'fromfav': Cart.moveFromFavorites(id); break;
      case 'clear': confirmClear = true; break;
      case 'clearyes': if (Cart.clear()) toast = { text: tx('emptied'), undo: true }; problems = []; break;
      case 'clearno': break;
      case 'undo': Cart.undo(); toast = null; break;
      case 'openpromo': promoOpen = true; render(); { const i = $('#promo-input'); if (i) i.focus(); } return;
      case 'promo': { const r = Cart.applyPromo($('#promo-input').value); promoMsg = r.ok ? { ok: true, text: tx('promoOk', { l: r.label }) } : { ok: false, text: promoError(r) }; break; }
      case 'unpromo': Cart.removePromo(); promoMsg = null; break;
      case 'checkout': goCheckout(); return;
      case 'pickdate': {
        const line = Cart.get(id);
        App.popover.calendar(el, { label: tx('date'), value: (line && line.date) || '', min: today(),
          onSelect: (d) => { if (Cart.setDate(id, d || null)) { problems = problems.filter((p) => p.id !== id); render(); } } });
        return;
      }
      case 'method': pay.method = el.dataset.m; ['holder', 'card', 'exp', 'cvv'].forEach((k) => { form.errors[k] = false; }); break;
      case 'back': step = 'cart'; form.errors = {}; break;
      case 'place': placeOrder(); return;
      default: return;
    }
    render();
  });

  const PAYFIELD = { 'p-holder': ['holder', 'holder'], 'p-number': ['number', 'card'], 'p-exp': ['exp', 'exp'], 'p-cvv': ['cvv', 'cvv'] };
  document.addEventListener('input', (ev) => {
    const pf = PAYFIELD[ev.target.id];
    if (pf) {
      const el = ev.target, [k, errKey] = pf;
      if (k === 'number') { el.value = fmtCard(el.value); const b = el.parentNode.querySelector('.brand'), br = brandOf(digits(el.value)); b.innerHTML = br || I.card; b.classList.toggle('on', !!br);
        const m = br === 'Visa' ? 'visa' : br === 'Mastercard' ? 'mastercard' : null;
        if (m && m !== pay.method) { pay.method = m; document.querySelectorAll('.wallet').forEach((w) => { const on = w.dataset.m === m; w.classList.toggle('on', on); w.setAttribute('aria-checked', on); }); }
      }
      if (k === 'exp') el.value = fmtExp(el.value);
      if (k === 'cvv') el.value = digits(el.value).slice(0, 4);
      pay[k] = el.value;
      if (form.errors[errKey]) { form.errors[errKey] = false; const fld = el.closest('.fld'); fld.classList.remove('bad'); if (fld.nextElementSibling && fld.nextElementSibling.classList.contains('fld__err')) fld.nextElementSibling.remove(); }
      return;
    }
    const key = ev.target.id === 'c-name' ? 'name' : ev.target.id === 'c-email' ? 'email' : null;
    if (!key) return;
    form[key] = ev.target.value;
    const ok = key === 'name' ? !!form.name.trim() : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim());
    if (form.errors[key] && ok) {             // fixed → drop the red state without redrawing (keeps the cursor)
      form.errors[key] = false;
      const fld = ev.target.closest('.fld');
      fld.classList.remove('bad');
      if (fld.nextElementSibling && fld.nextElementSibling.classList.contains('fld__err')) fld.nextElementSibling.remove();
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter') return;
    if (ev.target.id === 'promo-input') { const b = document.querySelector('[data-act="promo"]'); if (b) b.click(); }
    if (/^(c-name|c-email|p-holder|p-number|p-exp|p-cvv)$/.test(ev.target.id)) placeOrder();
  });

  // a card's "Add to cart" (suggestions) changes the cart outside this file → redraw
  let drawing = false;
  Cart.on(() => { if (drawing || step === 'done') return; drawing = true; setTimeout(() => { drawing = false; render(); }, 0); });
  render();
  // the "your bookings" list under the cart: get the latest from the server (data/accounts.json)
  window.addEventListener('accounts-changed', () => { if (step === 'cart') render(); });
  if (me()) Accounts.sync();
  // back from signing in (index.html?next=cart.html?checkout=1): go straight on to the details step
  if (params.get('checkout') === '1') {
    history.replaceState(null, '', 'cart.html');
    if (me() && !Cart.isEmpty()) goCheckout();
  }
});
