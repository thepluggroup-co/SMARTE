<?php

namespace App\Glomari;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Webkul\Product\Contracts\Product;
use Webkul\Product\Enums\SearchContextEnum;
use Webkul\Product\Repositories\ProductRepository;

class Variantes
{
    public function __construct(private ProductRepository $produits) {}

    public function handle(Request $request, Closure $next)
    {
        if (is_admin_request($request) || ! $request->query->has('variante')) {
            return $next($request);
        }

        $choix = $request->query()['variante'];
        abort_unless(is_string($choix) && Str::isUuid($choix), 404);
        $slug = urldecode(trim($request->getPathInfo(), '/'));
        $modele = $this->produits->setSearchContext(SearchContextEnum::STOREFRONT)->findBySlug($slug);
        if (! $this->visible($modele)) {
            return $next($request);
        }
        $racine = DB::table('glomari_produits')->where('product_id', $modele->id)->whereNull('parent_smarte')->value('id_smarte');
        abort_unless($racine, 404);
        $selection = DB::table('glomari_produits')->where('id_smarte', $choix)->where('parent_smarte', $racine)->value('product_id');
        $product = $selection ? $this->produits->find($selection) : null;
        abort_unless($this->visible($product), 404);

        return response()->view('shop::products.view', compact('product'));
    }

    public function options(Product $produit): array
    {
        $courante = DB::table('glomari_produits')->where('product_id', $produit->id)->first();
        if (! $courante) {
            return [];
        }
        $racine = $courante->parent_smarte ?? $courante->id_smarte;
        $modeleId = DB::table('glomari_produits')->where('id_smarte', $racine)->whereNull('parent_smarte')->value('product_id');
        $modele = $modeleId === $produit->id ? $produit : ($modeleId ? $this->produits->find($modeleId) : null);
        if (! $this->visible($modele)) {
            return [];
        }

        $variantes = DB::table('glomari_produits')->where('parent_smarte', $racine)->orderBy('product_id')->get();
        $fiche = route('shop.product_or_category.index', $modele->url_key);
        $options = [$this->option($modele, $fiche, $modele->name, $produit->id)];
        foreach ($variantes as $variante) {
            $version = $variante->product_id === $produit->id ? $produit : $this->produits->find($variante->product_id);
            if (! $this->visible($version)) {
                continue;
            }
            $libelle = [];
            foreach (json_decode($variante->attributs ?? '[]', true) as $attribut => $valeur) {
                $libelle[] = $attribut.' '.$valeur;
            }
            $options[] = $this->option(
                $version,
                $fiche.'?'.http_build_query(['variante' => $variante->id_smarte]),
                $libelle ? implode(' · ', $libelle) : $version->name,
                $produit->id,
            );
        }

        return count($options) > 1 ? $options : [];
    }

    private function visible(?Product $produit): bool
    {
        return $produit && $produit->url_key && $produit->visible_individually && $produit->status && $produit->isAvailableInChannel();
    }

    private function option(Product $produit, string $lien, string $libelle, int $courant): array
    {
        return [
            'lien' => $lien, 'libelle' => $libelle, 'courante' => $produit->id === $courant,
            'disponible' => $produit->isSaleable(), 'prix' => core()->currency($produit->price),
        ];
    }
}
