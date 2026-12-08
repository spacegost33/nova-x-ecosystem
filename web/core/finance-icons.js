const icons={finance:['hub','accounts','transactions','budgets','organize','savings','bills','debt','invest','tax','calc','reports'],pay:['hub','scan','history','invoice','split','send','banks','receive']};
export const financeIconPath=(product,section)=>Object.hasOwn(icons,product)&&icons[product].includes(section)?`/assets/${product}/${section}.svg`:null;
