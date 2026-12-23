/* Character engrave table - start */
const engrave_start = 0;

var engrave_data = {};
var engraveTableCounter = 0;


function initEngraveTable(){
	$(".character-engravetable").each(function(){
		var table = $(this);
		var id = 'engravetable-'+(++engraveTableCounter);
		$(this).attr('id',id);

		var levels = engraveLevels($(this));
		engrave_data[id] = {'levels': levels};

		$(this).find(".engrave-level").html('<input type="number" value="'+engrave_start+'" step="1" min="0" max="'+levels.length+'" />');
		$(this).find(".engrave-level input").on("input change", function(event){engraveChange(table, inputNumber($(this), 0, levels.length, engrave_data[id].level, event.type == 'change'));});
		$(this).find(".level").not(".tbd").on("click", function(){table.find(".engrave-level input").val($(this).attr('data-level')); engraveChange(table, parseInt($(this).attr('data-level')));});

		engraveChange($(this), engrave_start);
	});
}


function engraveChange (engraveTable, level){
	var data = engrave_data[engraveTable.attr('id')];
	data.level = level;

	engraveTable.find(".engrave-total").html('<span>' + $.map(engraveTotals(data.levels, level), function(total, stat_name){
		return $('<b>').text(stat_name).prop('outerHTML') + (('' in total) ? ' +' + total[''] : '') + (('%' in total) ? ' +' + total['%']/100 + '%' : '');
	}).join(',</span> <span>') + '</span>');

	//update StatCalc if present
	if (typeof statCalc['statTable-1'] !== 'undefined') {
		engraveLink('statTable-1', data.levels, level);
		statTableRecalc($(".character-stattable"));
	}
}


// The bonuses of each level students can reach, from the element's "HP +37;Attack +0.29%;" list of levels
function engraveLevels (element){
	return (element.attr('data-engrave') || '').replace(/;$/, '').split(';').slice(0, parseInt(element.attr('data-max-level'))).map(function (bonuses){
		return bonuses.split(', ').map(function (bonus){return /^(.+) \+([\d.]+)(%?)$/.exec(bonus);}).filter(Boolean);
	});
}


// Every stat the levels give, with what it adds up to at a level: a flat total ('') and a percentage ('%', in 1/100 of a percent)
function engraveTotals (levels, level){
	var totals = {};

	levels.forEach(function (bonuses, index){
		bonuses.forEach(function (bonus){
			var stat_name = bonus[1], unit = bonus[3];
			if (typeof totals[stat_name] == 'undefined') totals[stat_name] = {};
			if (typeof totals[stat_name][unit] == 'undefined') totals[stat_name][unit] = 0;
			if (index < level) totals[stat_name][unit] += Math.round(bonus[2] * (unit ? 100 : 1));
		});
	});

	return totals;
}


// Passes a level's totals to a stat table, for the stats it has
function engraveLink (id, levels, level){
	$.each(engraveTotals(levels, level), function(stat_name, total){
		var stat = stats_list_map[stat_name];
		if (typeof stat == 'undefined') return;
		statCalc[id].engrave.bonus[stat] = total[''] || 0;
		statCalc[id].engrave.bonus[stat+'%'] = (total['%'] || 0) / 100;
	});
}
/* Character engrave table - end */
