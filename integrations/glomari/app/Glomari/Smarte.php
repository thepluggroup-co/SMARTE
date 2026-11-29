<?php

namespace App\Glomari;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class Smarte
{
    public static function actif(): bool
    {
        return config('glomari.url') && config('glomari.organisation') && config('glomari.jeton') && config('glomari.lieu');
    }

    private function http(): PendingRequest
    {
        if (! self::actif()) {
            throw new RuntimeException('Configurez la connexion SMARTE de GLOMARI.');
        }

        return Http::baseUrl(rtrim(config('glomari.url'), '/').'/marketplace/'.config('glomari.organisation'))
            ->acceptJson()->connectTimeout(2)->timeout(4)->withoutRedirecting();
    }

    public function commande(array $payload): Response
    {
        return $this->http()->withToken(config('glomari.jeton'))->post('commandes', $payload);
    }

    public function lire(string $route, array $parametres = []): Response
    {
        return $this->http()->get($route, $parametres);
    }

    public function correspondances(array $parametres): Response
    {
        return $this->http()->withToken(config('glomari.jeton'))->get('commandes/glomari', $parametres);
    }

    public static function montant(mixed $valeur): int
    {
        $valeur = (string) $valeur;
        if (! preg_match('/^\d{1,15}(?:\.0+)?$/D', $valeur)) {
            throw new RuntimeException('Montant non entier en XAF.');
        }

        return (int) $valeur;
    }
}
