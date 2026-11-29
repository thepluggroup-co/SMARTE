<?php

namespace App\Glomari;

use Illuminate\Console\Command;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Routing\Events\RouteMatched;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\ServiceProvider as LaravelProvider;
use Webkul\Core\Models\CoreConfig;
use Webkul\Theme\Models\Section;

class ServiceProvider extends LaravelProvider
{
    public function boot(): void
    {
        $this->loadViewsFrom(resource_path('views/glomari'), 'glomari');

        Event::listen('bagisto.shop.layout.head.after', fn ($view) => $view->addTemplate('glomari::theme'));
        Event::listen('bagisto.shop.layout.content.after', function ($view) {
            if (request()->routeIs('shop.checkout.onepage.success')) {
                $this->lienSuivi($view, session('order_id'));
            }
        });
        Event::listen('bagisto.shop.customers.account.orders.view.before', function ($view) {
            $this->lienSuivi($view, $view->getParam('order')?->id);
        });
        Event::listen('bagisto.shop.products.name.after', function ($view) {
            $options = app(Variantes::class)->options($view->getParam('product'));
            if ($options) {
                $view->addTemplate('glomari::variantes', ['optionsVariantes' => $options]);
            }
        });
        Event::listen('checkout.order.save.after', [Commandes::class, 'enregistrer']);

        Event::listen(RouteMatched::class, function (RouteMatched $event) {
            if ($event->route->named('shop.checkout.onepage.orders.store') && ! in_array(Commandes::class, $event->route->middleware(), true)) {
                $event->route->middleware(Commandes::class);
            }
            if ($event->route->named('shop.product_or_category.index') && ! in_array(Variantes::class, $event->route->middleware(), true)) {
                $event->route->middleware(Variantes::class);
            }
        });

        if (! $this->app->routesAreCached()) {
            Route::middleware(['web', 'signed', 'throttle:30,1'])->get('/suivi-glomari/{reference}', function (string $reference, Smarte $smarte) {
                $commande = DB::table('glomari_commandes')->where('reference', $reference)->first();
                abort_unless($commande, 404);
                $statut = $commande->statut_smarte;
                $colis = null;
                if ($commande->reference_smarte && $commande->jeton_suivi) {
                    try {
                        $detail = $smarte->lire('commandes/'.$commande->reference_smarte, ['jeton' => Crypt::decryptString($commande->jeton_suivi)]);
                        if ($detail->successful()) {
                            $nouveau = $detail->json('statut');
                            if (is_string($nouveau) && $nouveau !== $statut) {
                                // Une réponse reçue en retard ne remplace pas un état lu par une autre requête.
                                DB::table('glomari_commandes')->where('reference', $reference)->where('statut_smarte', $statut)
                                    ->update(['statut_smarte' => $nouveau]);
                            }
                            $statut = DB::table('glomari_commandes')->where('reference', $reference)->value('statut_smarte');
                            $colis = $detail->json('colis.statut');
                        }
                    } catch (ConnectionException) {
                        // Affiche le dernier état connu.
                    }
                }
                $numero = DB::table('orders')->where('id', $commande->order_id)->value('increment_id');

                return response()->view('glomari::suivi', compact('commande', 'statut', 'colis', 'numero'))
                    ->header('Cache-Control', 'private, no-store')->header('Referrer-Policy', 'no-referrer');
            })->whereUuid('reference')->name('glomari.suivi');
        }

        if ($this->app->runningInConsole()) {
            $this->console();
            if (Smarte::actif()) {
                Schedule::command('glomari:transmettre')->everyTenSeconds()->withoutOverlapping(2);
                Schedule::command('glomari:catalogue')->everyMinute()->withoutOverlapping(2);
            }
        }
    }

    private function lienSuivi($view, ?int $orderId): void
    {
        $commande = $orderId ? DB::table('glomari_commandes')->where('order_id', $orderId)->first(['reference', 'etat']) : null;
        if ($commande) {
            $view->addTemplate('glomari::lien', ['reference' => $commande->reference, 'etat' => $commande->etat]);
        }
    }

    private function console(): void
    {
        Artisan::command('glomari:configurer-demo', function () {
            if (! app()->environment('local')) {
                $this->error('Configuration réservée à la base de démonstration locale.');

                return 1;
            }
            $channel = core()->getDefaultChannel();
            $locale = $channel->default_locale->code;
            Storage::disk('public')->put('glomari/logo.png', file_get_contents(public_path('glomari/logo.png')));
            $channel->forceFill(['logo' => 'glomari/logo.png']);
            $channel->translateOrNew($locale)->name = 'GLOMARI';
            $channel->translateOrNew($locale)->home_seo = [
                'meta_title' => 'GLOMARI · Boutique en ligne', 'meta_description' => 'Le catalogue GLOMARI et le retrait en magasin à Douala.',
            ];
            $channel->save();
            $premierAccueil = ! Section::where('channel_id', $channel->id)->where('name', 'Accueil GLOMARI')->exists();
            if ($premierAccueil) {
                DB::transaction(function () use ($channel, $locale) {
                    Section::where('channel_id', $channel->id)->whereIn('type', ['static_content', 'image_carousel'])
                        ->update(['status' => false, 'draft_status' => false]);
                    foreach ([
                        ['Accueil GLOMARI', 'static_content', 1, ['html' => view('glomari::accueil')->render()]],
                        ['Catalogue GLOMARI', 'product_carousel', 2, ['title' => 'Le catalogue GLOMARI', 'filters' => ['limit' => 8]]],
                    ] as [$nom, $type, $ordre, $options]) {
                        $section = new Section([
                            'name' => $nom, 'type' => $type, 'sort_order' => $ordre, 'draft_sort_order' => $ordre,
                            'status' => true, 'draft_status' => true, 'channel_id' => $channel->id, 'theme_code' => $channel->theme,
                        ]);
                        $section->translateOrNew($locale)->options = $options;
                        $section->translateOrNew($locale)->draft_options = $options;
                        $section->save();
                    }
                });
            }
            foreach ([
                'sales.carriers.free.active' => '1',
                'sales.carriers.free.title' => 'Retrait en magasin',
                'sales.carriers.free.description' => 'GLOMARI Mall Douala',
                'sales.carriers.flatrate.active' => '0',
                'sales.payment_methods.cashondelivery.active' => '1',
                'sales.payment_methods.cashondelivery.title' => 'Paiement au retrait',
                'sales.payment_methods.cashondelivery.description' => 'Essai local. Aucun débit en ligne.',
                'sales.payment_methods.cashondelivery.generate_invoice' => '0',
                'sales.payment_methods.moneytransfer.active' => '0',
                'customer.address.requirements.state' => '0',
                'customer.address.requirements.postcode' => '0',
            ] as $code => $valeur) {
                CoreConfig::updateOrCreate(['code' => $code, 'channel_code' => $channel->code, 'locale_code' => $locale], ['value' => $valeur]);
            }
            Artisan::call('cache:clear');
            $this->info('Canal GLOMARI configuré.');

            return 0;
        });
        Artisan::command('glomari:catalogue', function (Catalogue $catalogue) {
            $this->info($catalogue->synchroniser().' produit(s) synchronisé(s).');
        });
        Artisan::command('glomari:transmettre', function (Transmission $transmission) {
            $this->info($transmission->envoyer().' commande(s) transmise(s).');
        });
        Artisan::command('glomari:rejouer {reference}', function (string $reference) {
            $nombre = DB::table('glomari_commandes')->where('reference', $reference)->whereIn('etat', ['en_attente', 'a_verifier'])
                ->update(['etat' => 'en_attente', 'essayer_apres' => null, 'updated_at' => now()]);
            $this->info($nombre.' commande(s) remise(s) en file.');
        });
        Artisan::command('glomari:etat {reference?}', function (?string $reference = null) {
            $recherche = DB::table('glomari_commandes as g')->join('orders as o', 'o.id', '=', 'g.order_id')
                ->select('g.reference', 'o.increment_id', 'g.reference_smarte', 'g.etat', 'g.tentatives', 'g.derniere_erreur', 'g.updated_at');
            if ($reference) {
                $recherche->where(fn ($q) => $q->whereRaw('cast(g.reference as text) = ?', [$reference])
                    ->orWhere('g.reference_smarte', $reference)->orWhere('o.increment_id', $reference));
            }
            $this->table(['Référence GLOMARI', 'N° Bagisto', 'Référence SMARTE', 'État', 'Tentatives', 'Erreur', 'Mise à jour'],
                $recherche->orderByDesc('g.created_at')->limit(100)->get()->map(fn ($row) => (array) $row)->all());
        });
        Artisan::command('glomari:rapprocher', function (Smarte $smarte) {
            $locales = DB::table('glomari_commandes')->pluck('reference_smarte', 'reference');
            $distantes = collect();
            $suite = [];
            do {
                $page = $smarte->correspondances($suite)->throw()->json();
                foreach ($page as $commande) {
                    $distantes[$commande['reference_glomari']] = $commande['reference'];
                    if (! $locales->has($commande['reference_glomari'])) {
                        $this->warn('Commande SMARTE orpheline '.$commande['reference']);
                    } elseif ($locales[$commande['reference_glomari']] !== $commande['reference']) {
                        $this->warn('Correspondance à vérifier '.$commande['reference_glomari']);
                    }
                }
                if (count($page) === 250) {
                    $suite = ['apres' => $page[249]['reference_glomari']];
                }
            } while (count($page) === 250);
            foreach ($locales->keys()->diff($distantes->keys()) as $reference) {
                $this->warn('Commande absente de SMARTE '.$reference);
            }
            $produits = DB::table('glomari_produits')->pluck('product_id', 'id_smarte');
            foreach ($produits->keys()->chunk(100) as $lot) {
                $disponibilite = collect($smarte->lire('disponibilite', ['produits' => $lot->implode(',')])->throw()->json())->keyBy('produit_id');
                foreach ($lot as $id) {
                    $erp = (int) floor($disponibilite[$id]['lieux'][config('glomari.lieu')] ?? 0);
                    $produit = app(\Webkul\Product\Repositories\ProductRepository::class)->find($produits[$id]);
                    if (($quantite = $produit->totalQuantity()) !== $erp) {
                        $this->warn($produit->sku.' · disponible SMARTE '.$erp.' · disponible Bagisto '.$quantite);
                    }
                }
            }
            $this->info($locales->count().' commande(s) GLOMARI et '.$produits->count().' produit(s) rapproché(s).');
        });
    }
}
