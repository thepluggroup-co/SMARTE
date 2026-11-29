<?php

namespace App\Glomari;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Webkul\Category\Repositories\CategoryRepository;
use Webkul\Product\Contracts\Product;
use Webkul\Product\Repositories\ProductInventoryRepository;
use Webkul\Product\Repositories\ProductRepository;

class Catalogue
{
    public function __construct(
        private Smarte $smarte,
        private ProductRepository $produits,
        private ProductInventoryRepository $stocks,
        private CategoryRepository $categories,
        private Photos $photos,
    ) {}

    public function synchroniser(): int
    {
        return Cache::lock('glomari-catalogue', 90)->block(5, function () {
            $catalogue = $this->smarte->lire('catalogue')->throw()->json();
            $articles = $catalogue['catalogue'];
            $disponibilites = [];
            foreach (array_chunk(array_column($articles, 'id'), 100) as $lot) {
                $reponse = $this->smarte->lire('disponibilite', ['produits' => implode(',', $lot)])->throw();
                foreach ($reponse->json() as $v) {
                    $disponibilites[$v['produit_id']] = $v['lieux'][config('glomari.lieu')] ?? 0;
                }
            }
            $enAttente = [];
            foreach (DB::table('glomari_commandes')->where('etat', 'en_attente')->cursor() as $commande) {
                $payload = json_decode(Crypt::decryptString($commande->payload), true, flags: JSON_THROW_ON_ERROR);
                foreach ($payload['lignes'] as $ligne) {
                    $id = $ligne['produitId'];
                    $enAttente[$id] = ($enAttente[$id] ?? 0) + $ligne['quantite'];
                }
            }
            $categories = isset($catalogue['categories']) ? $this->classer($catalogue['categories']) : null;
            foreach ($articles as $article) {
                $id = $article['id'];
                $produit = $this->appliquer($article, (int) floor($disponibilites[$id] ?? 0), $enAttente[$id] ?? 0, $categories);
                if (isset($article['photos_versions'])) {
                    $this->photos->synchroniser($produit, $id, $article['photos_versions']);
                }
                event('catalog.product.update.after', $produit);
            }
            if (count($articles) < 2000) {
                foreach (DB::table('glomari_produits')->whereNotIn('id_smarte', array_column($articles, 'id'))->cursor() as $lien) {
                    $this->produits->update(['status' => false], $lien->product_id, ['status']);
                    $produit = $this->produits->find($lien->product_id);
                    $this->photos->synchroniser($produit, $lien->id_smarte, []);
                    event('catalog.product.update.after', $produit);
                }
            }

            return count($articles);
        });
    }

    private function classer(array $articles): array
    {
        return DB::transaction(function () use ($articles) {
            $channel = core()->getDefaultChannel();
            $locale = $channel->default_locale->code;
            $correspondances = DB::table('glomari_categories')->pluck('category_id', 'id_smarte')->all();
            $actives = [];
            foreach ($articles as $article) {
                $id = $article['id'];
                $parent = $article['parent_id'] ? $actives[$article['parent_id']] : $channel->root_category_id;
                $categorie = isset($correspondances[$id])
                    ? $this->categories->findOrFail($correspondances[$id])
                    : $this->categories->create([
                        'parent_id' => $parent, 'status' => true, 'position' => 1, 'display_mode' => 'products_only',
                        $locale => ['name' => $article['nom'], 'slug' => Str::slug($article['nom']).'-'.substr($id, 0, 8)],
                    ]);
                $categorie->translateOrNew($locale)->name = $article['nom'];
                $categorie->fill(['parent_id' => $parent, 'status' => true])->save();
                if (! isset($correspondances[$id])) {
                    DB::table('glomari_categories')->insert(['id_smarte' => $id, 'category_id' => $categorie->id]);
                }
                $actives[$id] = $categorie->id;
            }
            foreach (array_diff_key($correspondances, $actives) as $id) {
                $this->categories->findOrFail($id)->update(['status' => false]);
            }

            return ['actives' => $actives, 'gerees' => array_values($actives + $correspondances)];
        });
    }

    private function appliquer(array $article, int $disponible, int $enAttente, ?array $categories): Product
    {
        $channel = core()->getDefaultChannel();
        $source = $channel->inventory_sources()->where('status', 1)->firstOrFail();
        $locale = $channel->default_locale->code;
        return DB::transaction(function () use ($article, $disponible, $enAttente, $channel, $source, $locale, $categories) {
            $id = DB::table('glomari_produits')->where('id_smarte', $article['id'])->value('product_id');
            $sku = (string) $article['code'];
            $existant = $this->produits->findOneByField('sku', $sku);
            if ($existant && (int) $existant->id !== (int) $id) {
                throw new RuntimeException('SKU déjà utilisé dans Bagisto : '.$sku);
            }
            $description = strip_tags($article['vente']['description'] ?? $article['nom']);
            $variantes = [];
            foreach ($article['attributs'] ?? [] as $attribut => $valeur) {
                $variantes[] = $attribut.' : '.$valeur;
            }
            if ($variantes) {
                $description .= ' · '.implode(' · ', $variantes);
            }
            $attributs = [
                'locale' => $locale, 'channel' => $channel->code, 'sku' => $sku, 'name' => $article['nom'],
                'price' => Smarte::montant($article['prix_ttc']), 'status' => true, 'visible_individually' => true,
                'description' => e($description), 'short_description' => e(Str::limit($description, 170)),
            ];
            if (! $id) {
                $famille = DB::table('attribute_families')->where('code', 'default')->value('id');
                $produit = $this->produits->create(['type' => 'simple', 'attribute_family_id' => $famille, 'sku' => $sku]);
                $id = $produit->id;
                DB::table('glomari_produits')->insert(['id_smarte' => $article['id'], 'product_id' => $id]);
                $this->produits->update($attributs + [
                    'url_key' => Str::slug($article['nom']).'-'.substr($article['id'], 0, 8),
                    'weight' => 1, 'guest_checkout' => true, 'manage_stock' => true,
                    'channels' => [$channel->id], 'categories' => [$channel->root_category_id],
                ], $id);
            } else {
                $this->produits->update($attributs, $id, ['name', 'price', 'status', 'visible_individually', 'description', 'short_description']);
            }
            DB::table('glomari_produits')->where('id_smarte', $article['id'])->update([
                'parent_smarte' => $article['parent_id'] ?? null,
                'attributs' => json_encode($article['attributs'] ?? [], JSON_THROW_ON_ERROR),
            ]);
            $produit = $this->produits->find($id);
            if ($categories !== null) {
                $classement = $categories['actives'][$article['categorie']['id'] ?? ''] ?? null;
                $existantes = $produit->categories()->pluck('categories.id')->all();
                $choix = array_diff($existantes, $categories['gerees']);
                $produit->categories()->sync(array_unique($classement ? [...$choix, $classement] : $choix));
            }
            // Le disponible ERP comprend déjà ses réservations. Seules les commandes locales en attente s'y ajoutent.
            $reserveBagisto = (int) $produit->ordered_inventories()->where('channel_id', $channel->id)->sum('qty');
            $this->stocks->saveInventories(['inventories' => [$source->id => max(0, $disponible + $reserveBagisto - $enAttente)]], $produit);

            return $produit;
        });
    }
}
