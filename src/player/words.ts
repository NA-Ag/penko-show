/** Playback words: English, French, Portuguese, German, Italian. */
const list=`Next|Suivant|Seguinte|Weiter|Avanti
Previous|Précédent|Anterior|Zurück|Indietro
Exit|Quitter|Sair|Beenden|Esci
Play again|Rejouer|Repetir|Erneut starten|Ripeti
Map|Carte|Mapa|Karte|Mappa
Close map|Fermer la carte|Fechar mapa|Karte schließen|Chiudi mappa
Fit|Ajuster|Ajustar|Einpassen|Adatta
Choose a slide|Choisir une diapositive|Escolher slide|Folie auswählen|Scegli diapositiva
Choose an answer|Choisir une réponse|Escolher resposta|Antwort wählen|Scegli una risposta
Correct!|Bravo !|Correto!|Richtig!|Corretto!
Try again|Réessayer|Tentar de novo|Erneut versuchen|Riprova
Reveal answer|Voir la réponse|Mostrar resposta|Antwort zeigen|Mostra risposta
Hide answer|Masquer la réponse|Ocultar resposta|Antwort ausblenden|Nascondi risposta
Play|Lire|Reproduzir|Abspielen|Riproduci
Pause|Pause|Pausa|Pause|Pausa
Reset|Réinitialiser|Redefinir|Zurücksetzen|Ripristina
Live tools|Outils en direct|Ferramentas ao vivo|Live-Werkzeuge|Strumenti dal vivo
Close tools|Fermer les outils|Fechar ferramentas|Werkzeuge schließen|Chiudi strumenti
Blackout|Écran noir|Tela preta|Schwarzbild|Schermo nero
Board style|Style du tableau|Estilo do quadro|Tafelstil|Stile lavagna
Chalkboard|Tableau noir|Quadro negro|Kreidetafel|Lavagna
Clear|Effacer|Limpar|Leeren|Cancella
Eraser|Gomme|Borracha|Radierer|Gomma
Grid|Quadrillage|Grade|Raster|Griglia
Highlighter|Surligneur|Marca-texto|Textmarker|Evidenziatore
Ink colour|Couleur|Cor da tinta|Farbe|Colore
Ink width|Épaisseur|Espessura|Strichbreite|Spessore
Interact|Interagir|Interagir|Interagieren|Interagisci
Laser|Laser|Laser|Laser|Laser
Magnifier|Loupe|Lupa|Lupe|Lente
Pause media|Suspendre le média|Pausar mídia|Medien pausieren|Metti in pausa
Play media|Lire le média|Reproduzir mídia|Medien abspielen|Riproduci media
Replay media|Relire le média|Repetir mídia|Medien neu starten|Ripeti media
Pen|Stylo|Caneta|Stift|Penna
Plain|Uni|Liso|Leer|Bianco
Redo|Rétablir|Refazer|Wiederholen|Ripeti
Ruled|Ligné|Pautado|Liniert|A righe
Save annotated PNG|Enregistrer le PNG annoté|Salvar PNG anotado|Kommentiertes PNG speichern|Salva PNG annotato
Spotlight|Projecteur|Holofote|Lichtkegel|Riflettore
Undo|Annuler|Desfazer|Rückgängig|Annulla
Whiteboard|Tableau blanc|Quadro branco|Whiteboard|Lavagna bianca
Ink lasts until you exit. Save a PNG to keep it. W · whiteboard   B · blackout|Enregistrez un PNG avant de quitter pour conserver les annotations. W · tableau   B · écran noir|Salve um PNG antes de sair para manter as anotações. W · quadro   B · tela preta|Zum Behalten vor dem Beenden als PNG speichern. W · Whiteboard   B · Schwarzbild|Salva un PNG prima di uscire per conservare le note. W · lavagna   B · schermo nero`
export function playerWords(language:string):Partial<Record<string,string>>{
 const n=['fr','pt','de','it'].indexOf(language)
 return Object.fromEntries(list.split('\n').map(line=>{const [key,...values]=line.split('|');return [key,values[n]]}))
}
