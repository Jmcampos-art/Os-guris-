# OS GURIS

Aplicação web de competição saudável com contas Firebase, grupos e convites por link.

## Integração Firebase incluída
- Firebase Authentication por e-mail e senha.
- Criação de grupo (amigos até 8, casal até 2, individual 1).
- Convite por link aleatório com validade de 7 dias.
- Solicitação de entrada e aprovação pelo criador.
- Identificação por UID do Firebase, não pelo nome.
- Documento de estado compartilhado no Firestore e atualização em tempo real.

## Configuração
1. Projeto Firebase: `os-guris-77ae0`.
2. Authentication: habilite E-mail/senha (Google pode permanecer ativado).
3. Cloud Firestore: banco `(default)`.
4. Publique o conteúdo de `firestore.rules` na aba Regras do Firestore.
5. Faça deploy do site no Render.

A configuração web do Firebase no `firebase.js` é pública por design. Nunca coloque service-account, chave privada ou credenciais administrativas no frontend.

## Observações importantes
- Convites expiram em 7 dias. Para revogação imediata, desative o documento correspondente em `invites/{token}` no Firestore.
- O estado do jogo é compartilhado no documento `groups/{groupId}/shared/appState`. Nesta versão inicial, membros autenticados do mesmo grupo podem escrever nesse estado; portanto, a pontuação ainda depende da confiança entre participantes e não é antifraude. Para pontuação resistente a manipulação, a próxima etapa é mover o registro/validação para Cloud Functions ou outro backend confiável.
- Regras de Firestore devem ser revisadas antes de uso público em larga escala.
- O projeto usa SDK Firebase modular por CDN e não exige etapa de build.
