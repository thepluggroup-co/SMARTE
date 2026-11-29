<?php

namespace App\Glomari;

use Closure;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Webkul\Checkout\Facades\Cart;
use Webkul\Sales\Transformers\OrderResource;

class Commandes
{
    public function __construct(private Smarte $smarte) {}

    public function handle(Request $request, Closure $next)
    {
        if (! Smarte::actif() || ! ($cart = Cart::getCart()) || ! $cart->billing_address || ! $cart->payment || ! $cart->selected_shipping_rate) {
            return $next($request);
        }

        return Cache::lock('glomari-cart:'.$cart->id, 45)->block(8, function () use ($cart, $request, $next) {
            $existing = DB::table('glomari_commandes')->where('cart_id', $cart->id)->first();
            if ($existing) {
                session()->flash('order_id', $existing->order_id);

                return response()->json(['data' => ['redirect' => true, 'redirect_url' => route('shop.checkout.onepage.success')]]);
            }

            try {
                $payload = $this->payload((new OrderResource($cart))->jsonSerialize());
            } catch (RuntimeException $e) {
                return response()->json(['message' => $e->getMessage()], 409);
            }

            $devis = [...$payload, 'glomari' => ['version' => 1, 'devise' => 'XAF', 'devis' => true]];
            try {
                $resultat = $this->smarte->commande($devis);
                if ($resultat->successful()) {
                    $lignes = collect($resultat->json('lignes'))->keyBy('produit_id');
                    $total = Smarte::montant($resultat->json('total_ttc'));
                    foreach ($payload['lignes'] as $ligne) {
                        if ((int) ($lignes[$ligne['produitId']]['total_ttc'] ?? -1) !== $ligne['totalAttenduTtc']) {
                            return $this->prixModifie($total);
                        }
                    }
                    if ($total !== $payload['glomari']['totalAttenduTtc']) {
                        return $this->prixModifie($total);
                    }
                } elseif ($resultat->clientError() && $resultat->status() !== 429) {
                    return response()->json(['message' => $resultat->json('erreur') === 'stock_insuffisant'
                        ? 'La quantité demandée n’est plus disponible. Modifiez votre panier.'
                        : 'La commande doit être vérifiée. Revenez à votre panier.'], 409);
                }
            } catch (ConnectionException) {
                // La commande locale reste en attente de confirmation tant que SMARTE est inaccessible.
            }

            $request->attributes->set('glomari.payload', $payload);

            return $next($request);
        });
    }

    private function prixModifie(int $total)
    {
        return response()->json([
            'message' => 'Un prix a changé. Nouveau total : '.number_format($total, 0, ',', ' ').' FCFA. Revenez au panier après son actualisation.',
            'total_ttc' => $total,
        ], 409);
    }

    private function payload(array $data): array
    {
        if ($data['payment']['method'] !== 'cashondelivery' || ($data['shipping_method'] ?? null) !== 'free_free'
            || $data['order_currency_code'] !== 'XAF' || Smarte::montant($data['discount_amount']) !== 0) {
            throw new RuntimeException('Choisissez le retrait en magasin et le paiement au retrait en FCFA.');
        }
        $ids = collect($data['items'])->pluck('product_id');
        $mapping = DB::table('glomari_produits')->whereIn('product_id', $ids)->pluck('id_smarte', 'product_id');
        $lignes = [];
        foreach ($data['items'] as $item) {
            $uuid = $mapping[$item['product_id']] ?? null;
            if (! $uuid || $item['type'] !== 'simple' || isset($lignes[$uuid])) {
                throw new RuntimeException('Ce produit ne peut pas être commandé via SMARTE.');
            }
            $lignes[$uuid] = ['produitId' => $uuid, 'quantite' => (int) $item['qty_ordered'], 'totalAttenduTtc' => Smarte::montant($item['total_incl_tax'])];
        }
        $adresse = $data['billing_address'];

        return [
            'lieuId' => config('glomari.lieu'),
            'lignes' => array_values($lignes),
            'nomClient' => trim($adresse['first_name'].' '.$adresse['last_name']),
            'telephone' => $adresse['phone'],
            'modeLivraison' => 'retrait_magasin',
            'moyenPaiement' => 'a_la_livraison',
            'glomari' => ['version' => 1, 'devise' => 'XAF', 'totalAttenduTtc' => Smarte::montant($data['grand_total'])],
        ];
    }

    public function enregistrer($order): void
    {
        $payload = request()->attributes->get('glomari.payload');
        if (! $payload) {
            return;
        }
        $reference = (string) Str::uuid();
        $payload['glomari']['reference'] = $reference;
        if ($payload['glomari']['totalAttenduTtc'] !== Smarte::montant($order->grand_total)) {
            throw new RuntimeException('Le total a changé pendant la confirmation.');
        }
        DB::table('glomari_commandes')->insert([
            'reference' => $reference, 'order_id' => $order->id, 'cart_id' => $order->cart_id,
            'payload' => Crypt::encryptString(json_encode($payload, JSON_THROW_ON_ERROR)),
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }
}
