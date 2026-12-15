# Segurança do OS GURIS

## O que foi reforçado

- Firestore exige autenticação para operações privadas.
- Leitura de grupos e dados compartilhados exige vínculo de membro.
- Só o proprietário pode aprovar/recusar solicitações e editar registros de membros.
- Participantes não podem editar ou excluir o próprio registro de membro.
- Tipo, proprietário e limite máximo do grupo ficam imutáveis após a criação.
- Convites usam validade armazenada como Timestamp, expiram em 7 dias e podem ser revogados.
- Solicitações só podem ser criadas com convite ativo e válido.
- Listagem pública de convites é bloqueada.

## Publicar as regras no Firebase (obrigatório)

O arquivo `firestore.rules` no GitHub não altera automaticamente as regras que já estão ativas no Firebase Console.

1. Abra Firebase Console > projeto **os-guris-77ae0** > Firestore Database > **Regras**.
2. Substitua o conteúdo atual pelo conteúdo completo deste arquivo `firestore.rules`.
3. Clique em **Publicar**.
4. Faça um teste com duas contas: proprietário e participante. Confirme criação de grupo, convite, solicitação, aprovação, leitura do ranking e registro de atividade.

Não deixe regras em modo de teste nem publique regras com acesso global.

## Configurações adicionais recomendadas

- Authentication > Configurações: habilite proteção contra enumeração de e-mails, se disponível.
- Authentication > Configurações > Domínios autorizados: mantenha apenas os domínios usados pelo projeto.
- App Check: registre o aplicativo Web e configure reCAPTCHA Enterprise ou o provedor recomendado pelo Firebase; depois monitore métricas e ative a aplicação para Cloud Firestore.
- Ative alertas de orçamento/uso no Google Cloud e monitore erros de autenticação e Firestore.

## Limitação importante: integridade da pontuação

A versão atual salva o estado inteiro da competição em `groups/{groupId}/shared/appState`. Para não quebrar o funcionamento atual, as regras ainda permitem que membros autenticados do grupo escrevam nesse documento. Isso significa que um participante tecnicamente pode adulterar pontuações ou histórico.

As regras de segurança não conseguem provar que uma tarefa realmente aconteceu. Para proteger pontuação contra fraude, a próxima etapa é migrar registros de atividades para documentos individuais e validar cada lançamento em uma Cloud Function/servidor confiável, com limites, autoria e cálculo de pontos no servidor. Até essa migração, não considere o ranking inviolável.

## Chaves e dados

A configuração Firebase Web (incluindo `apiKey`) identifica o projeto e não substitui as regras de segurança. Nunca coloque service-account JSON, chaves privadas ou credenciais administrativas no frontend ou neste repositório.
