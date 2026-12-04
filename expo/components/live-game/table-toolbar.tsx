import {Children, type ReactNode} from 'react';
import {ScrollView, View} from 'react-native';

/** Keep terminal actions pinned on phones; give every tablet control equal spacing. */
export function TableToolbar({vertical, expanded, children}: {
  vertical: boolean;
  expanded: boolean;
  children: ReactNode;
}) {
  const controls=Children.toArray(children);
  if(expanded)return <View style={{flex:1,alignSelf:'stretch',flexDirection:vertical?'column':'row',alignItems:'center',justifyContent:'space-between'}}>{controls}</View>;
  return <>
    {controls[0]}
    <ScrollView
      horizontal={!vertical}
      style={{flex:1,...(vertical?{marginVertical:8}:{marginHorizontal:8})}}
      showsHorizontalScrollIndicator showsVerticalScrollIndicator
      contentContainerStyle={{flexDirection:vertical?'column':'row',alignItems:'center',justifyContent:'center',flexGrow:1,gap:8}}
    >{controls.slice(1,-1)}</ScrollView>
    {controls.at(-1)}
  </>;
}
