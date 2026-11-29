<?php

namespace App\Glomari;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class Transmission
{
    public function __construct(private Smarte $smarte) {}

    public function envoyer(): int
    {
        $nombre = 0;
        $eligibles = DB::table('glomari_commandes')->where('etat', 'en_attente')
            ->where(fn ($q) => $q->whereNull('essayer_apres')->orWhere('essayer_apres', '<=', now()))
            ->oldest()->limit(20)->pluck('reference');
        foreach ($eligibles as $reference) {
            $nombre += DB::transaction(fn () => $this->transmettre($reference));
        }

        return $nombre;
    }

    private function transmettre(string $reference): int
    {
        $ligne = DB::table('glomari_commandes')->where('reference', $reference);
        $commande = (clone $ligne)->lockForUpdate()->first();
        if ($commande->etat !== 'en_attente' || ($commande->essayer_apres && now()->lt($commande->essayer_apres))) {
            return 0;
        }
        $tentatives = $commande->tentatives + 1;
        $maj = ['tentatives' => $tentatives, 'updated_at' => now()];
        try {
            $payload = json_decode(Crypt::decryptString($commande->payload), true, flags: JSON_THROW_ON_ERROR);
            $reponse = $this->smarte->commande($payload);
            $web = $reponse->json('reference');
            $jeton = $reponse->json('jeton');
            if ($reponse->status() === 201
                && $reponse->json('reference_glomari') === $reference
                && is_string($web) && preg_match('/^WEB-\d{4}-\d{6}$/D', $web)
                && is_string($jeton) && preg_match('/^[\w-]{43}$/D', $jeton)) {
                $ligne->update($maj + [
                    'etat' => 'transmise', 'reference_smarte' => $web, 'statut_smarte' => $reponse->json('statut'),
                    'jeton_suivi' => Crypt::encryptString($jeton), 'derniere_erreur' => null, 'essayer_apres' => null,
                ]);

                return 1;
            }
            $erreur = $reponse->json('erreur');
            $maj['derniere_erreur'] = is_string($erreur) && preg_match('/^[a-z_]{1,70}$/D', $erreur) ? $erreur : 'http_'.$reponse->status();
            if ($reponse->clientError() && $reponse->status() !== 429) {
                $maj['etat'] = 'a_verifier';
                $ligne->update($maj + ['essayer_apres' => null]);

                return 0;
            }
        } catch (ConnectionException) {
            $maj['derniere_erreur'] = 'smarte_indisponible';
        }
        $ligne->update($maj + ['essayer_apres' => now()->addSeconds(min(600, 5 * 2 ** min(7, $tentatives - 1)))]);

        return 0;
    }
}
