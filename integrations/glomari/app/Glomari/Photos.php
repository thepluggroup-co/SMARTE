<?php

namespace App\Glomari;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Webkul\Product\Contracts\Product;
use Webkul\Product\Repositories\ProductImageRepository;

class Photos
{
    private const FORMATS = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

    private int $telechargements = 0;

    private ?float $debut = null;

    public function __construct(private Smarte $smarte, private ProductImageRepository $images) {}

    public function synchroniser(Product $produit, string $idSmarte, array $photos): void
    {
        $prefixe = $this->images->getProductDirectory($produit).'/glomari/';
        $existantes = [];
        foreach ($produit->images()->where('path', 'like', $prefixe.'%')->get() as $image) {
            if (preg_match('/^([1-4])-(\d{1,19})\.(jpg|png|webp)$/D', substr($image->path, strlen($prefixe)), $resultat)) {
                $existantes[(int) $resultat[1]] = [$image, $resultat[2]];
            }
        }

        $positions = [];
        foreach ($photos as $photo) {
            $position = $photo['position'];
            $version = $photo['version'];
            if (! is_int($position) || $position < 1 || $position > 4 || ! is_string($version) || ! preg_match('/^\d{1,19}$/D', $version)) {
                Log::warning('glomari.photo.version', ['produit' => $idSmarte]);

                return;
            }
            $positions[$position] = true;
            [$ancienne, $ancienneVersion] = $existantes[$position] ?? [null, null];
            if ($ancienneVersion === $version && Storage::exists($ancienne->path)) {
                continue;
            }

            // Une importation initiale importante se poursuit au passage suivant.
            $this->debut ??= microtime(true);
            if ($this->telechargements >= 80 || microtime(true) - $this->debut > 25) {
                continue;
            }
            $this->telechargements++;
            $fichier = $this->charger($idSmarte, $position, $version);
            if (! $fichier) {
                continue;
            }
            [$octets, $extension] = $fichier;
            $chemin = $prefixe.$position.'-'.$version.'.'.$extension;
            if (! Storage::put($chemin, $octets)) {
                Log::warning('glomari.photo.stockage', ['produit' => $idSmarte, 'position' => $position]);

                continue;
            }
            $ancienChemin = $ancienne?->path;
            if ($ancienne) {
                $ancienne->update(['path' => $chemin]);
            } else {
                $this->images->create(['product_id' => $produit->id, 'path' => $chemin, 'type' => 'images', 'position' => $position]);
            }
            if ($ancienChemin && $ancienChemin !== $chemin) {
                Storage::delete($ancienChemin);
            }
        }

        foreach (array_diff_key($existantes, $positions) as [$image]) {
            $chemin = $image->path;
            $image->delete();
            Storage::delete($chemin);
        }
    }

    private function charger(string $idSmarte, int $position, string $version): ?array
    {
        try {
            $reponse = $this->smarte->lire('produits/'.$idSmarte.'/photos/'.$position);
        } catch (ConnectionException) {
            Log::warning('glomari.photo.indisponible', ['produit' => $idSmarte, 'position' => $position]);

            return null;
        }
        if ($reponse->status() !== 200 || $reponse->header('ETag') !== '"'.$version.'"') {
            Log::warning('glomari.photo.snapshot', ['produit' => $idSmarte, 'position' => $position, 'http' => $reponse->status()]);

            return null;
        }
        $octets = $reponse->body();
        $format = $reponse->header('Content-Type');
        $dimensions = strlen($octets) <= 512 * 1024 ? @getimagesizefromstring($octets) : false;
        if (! isset(self::FORMATS[$format]) || ! $dimensions || $dimensions['mime'] !== $format
            || $dimensions[0] * $dimensions[1] > 16_000_000) {
            Log::warning('glomari.photo.format', ['produit' => $idSmarte, 'position' => $position]);

            return null;
        }

        return [$octets, self::FORMATS[$format]];
    }
}
