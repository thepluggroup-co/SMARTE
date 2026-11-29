<div class="glomari-suivi">
    @if ($etat === 'en_attente')
        <p>Votre demande est enregistrée. Le stock est en attente de confirmation.</p>
    @elseif ($etat === 'a_verifier')
        <p>Votre commande est en cours de vérification.</p>
    @endif
    <a href="{{ URL::signedRoute('glomari.suivi', ['reference' => $reference]) }}">Suivre ma commande GLOMARI</a>
</div>
