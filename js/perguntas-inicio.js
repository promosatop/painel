/* Perguntas ilustradas do Início: três por dia, uma de cada coluna (natureza; território e memória; sociedade e economia).
   Cada tema aparece uma vez a cada nove dias; Clima e Patrimônio, duas, para fechar os trios. As perguntas são as mesmas do topo dos temas (.id-q, no index.html).
   Só as imagens do trio mostrado são baixadas. Riscos e desastres fica fora, para o Início não parecer aviso de risco.
   Colunas de cada item: aba, desenho (classe em css/identidade.css), tipo (m = mapa do município, g = gráfico, vazio = cobre o quadro), tema, pergunta. */
(function(){
var P=[
 [['bacias','agua','','Rios e bacias','Para onde corre a água?'],['arqueologia','minas','','Arqueologia','O que o ouro deixou?'],['populacao','populacao','g','População','Quem mora em Ouro Preto?']],
 [['vegetacao','mata','m','Vegetação','O que mudou na mata?'],['patrimonio','patrimonio','','Patrimônio','O que Ouro Preto guarda?'],['seguranca','seguranca','g','Segurança pública','O que mudou na violência?']],
 [['clima','clima','g','Clima','Por que a neblina gosta de Ouro Preto?'],['licenciamento','licenciamento','m','Licenciamento ambiental','O que foi pedido ao Estado?'],['saude','saude','m','Saúde','Onde está o cuidado?']],
 [['biodiversidade','biodiversidade','g','Flora e fauna','O que floresce nesta serra?'],['bairros','bairros','','Bairros da Sede','De que bairros é feita a cidade?'],['diversificacao','diversificacao','g','Diversificação econômica','Quanto dependemos do minério?']],
 [['atrativos','atrativos','m','Atrativos naturais','Aonde a natureza leva?'],['urbanizacao','urbanizacao','','Urbanização','Para onde a cidade cresce?'],['desigualdade','desigualdade','g','Desigualdade','Quem ganha quanto?']],
 [['espeleologia','espeleologia','m','Espeleologia','O que a rocha esconde?'],['saneamento','saneamento','g','Saneamento e qualidade da água','Para onde vai o esgoto?'],['economia','economia','g','Economia, trabalho e renda','De que trabalho vive a cidade?']],
 [['energia','energia','g','Energia e emissões','Quanto sol vira energia?'],['distritos','distritos','m','Distritos','De quantos lugares é feito Ouro Preto?'],['financas','financas','g','Finanças da Prefeitura','De onde vem o dinheiro?']],
 [['ar','ar','g','Qualidade do ar','Que ar se respira aqui?'],['mineracao','ferro','m','Mineração','Onde a mineração avançou?'],['qualidade','qualidade','g','Qualidade de vida','A vida melhorou?']],
 [['clima','clima','g','Clima','Por que a neblina gosta de Ouro Preto?'],['patrimonio','patrimonio','','Patrimônio','O que Ouro Preto guarda?'],['educacao','educacao','g','Educação','Quem está na escola?']]
];
var el=document.getElementById('idTres'),n=document.getElementById('idTresN');if(!el)return;
var h=new Date(),dia=Math.round((Date.UTC(h.getFullYear(),h.getMonth(),h.getDate())-Date.UTC(2026,11,25))/864e5),i=((dia%P.length)+P.length)%P.length;
function mostrar(){
 el.innerHTML=P[i].map(function(p){return '<button type="button" class="id-pl id-'+p[1]+(p[2]?' id-pl-'+p[2]:'')+'" data-goto="'+p[0]+'"><span><small>'+p[3]+'</small><b>'+p[4]+'</b></span></button>';}).join('');
 el.scrollLeft=0;
}
mostrar();
document.querySelectorAll('[data-idm]').forEach(function(b){b.addEventListener('click',function(){
 i=(i+ +b.dataset.idm+P.length)%P.length;mostrar();
 n.textContent='Perguntas: '+P[i].map(function(p){return p[4];}).join(' ');
});});
})();
