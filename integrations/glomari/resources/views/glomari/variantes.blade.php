<nav class="glomari-variantes" aria-label="Versions du produit">
    <p>Choisir une version</p>
    <ul>
        @foreach ($optionsVariantes as $option)
            <li>
                <a href="{{ $option['lien'] }}" @if($option['courante']) aria-current="page" @endif>
                    <strong>{{ $option['libelle'] }}</strong>
                    <span>{{ $option['prix'] }}{{ $option['disponible'] ? '' : ' · Indisponible' }}</span>
                </a>
            </li>
        @endforeach
    </ul>
</nav>
