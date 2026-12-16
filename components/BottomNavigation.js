import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

import {
 House,
 Layers,
 ChartNoAxesColumn,
 Settings,
} from 'lucide-react-native';

const tabs = [
 {
 id: '1',
 title: 'Главная',
 Icon: House,
 isDefault: true,
 },
 {
 id: '2',
 title: 'Карточки',
 Icon: Layers,
 isDefault: false,
 },
 {
 id: '3',
 title: 'Статистика',
 Icon: ChartNoAxesColumn,
 isDefault: false,
 },
 {
 id: '4',
 title: 'Настройки',
 Icon: Settings,
 isDefault: false,
 },
];

export default function BottomNavigation({
 activeTab,
 onTabPress,
}) {
 return (
 <View style={styles.container}>
 {tabs.map(({ id, title, Icon, isDefault }) => {
 const isActive = activeTab ? activeTab === id: isDefault;

 return (
 <Pressable
 key={id}
 style={styles.tab}
 onPress={() => onTabPress?.(id)}
 >
 <Icon
 size={24}
 color={isActive ? '#3158CE' : '#9299A8'}
 strokeWidth={2}
 />

 <Text
 style={[
 styles.label,
 isActive && styles.activeLabel,
 ]}
 >
 {title}
 </Text>
 </Pressable>
 );
 })}
 </View>
 );
}

const styles = StyleSheet.create({
 container: {
 height: 115,
 flexDirection: 'row',
 alignItems: 'center',
 justifyContent: 'space-around',
 backgroundColor: '#FFFFFF',
 borderTopWidth: 1,
 borderTopColor: '#EEEEEE',
 paddingBottom: 55,
 },

 tab: {
 flex: 1,
 alignItems: 'center',
 justifyContent: 'center',
 gap: 5,
 },

 label: {
 fontSize: 11,
 color: '#9299A8',
 },

 activeLabel: {
 color: '#3158CE',
 fontWeight: '600',
 },
});