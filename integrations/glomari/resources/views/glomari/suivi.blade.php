<x-shop::layouts>
    <x-slot:title>Commande {{ $numero }} · GLOMARI</x-slot>
    <section class="glomari-suivi glomari-page">
        <h1>Commande {{ $numero }}</h1>
        @php
            $etats = ['reservee' => 'Stock réservé', 'payee' => 'Payée', 'facturee' => 'Facturée', 'expediee' => 'Expédiée',
                'livree' => 'Remise au client', 'annulee' => 'Annulée', 'expiree' => 'Réservation expirée', 'a_rembourser' => 'Remboursement en cours'];
        @endphp
        <dl>
            <dt>Traitement</dt>
            <dd>{{ $commande->etat === 'a_verifier' ? 'Commande en cours de vérification' : ($etats[$statut] ?? 'En attente de confirmation') }}</dd>
            @if ($commande->reference_smarte)
                <dt>Référence SMARTE</dt><dd>{{ $commande->reference_smarte }}</dd>
            @endif
            @if ($colis)
                <dt>Expédition</dt><dd>{{ ucfirst($colis) }}</dd>
            @endif
            <dt>Paiement</dt><dd>{{ in_array($statut, ['payee', 'facturee', 'livree']) ? 'Confirmé' : 'Au retrait' }}</dd>
        </dl>
        <a href="{{ route('shop.home.index') }}">Revenir à la boutique</a>
    </section>
</x-shop::layouts>
