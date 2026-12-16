import React from 'react';
import {
 View,
 Text,
 StyleSheet,
 ScrollView,
 TouchableOpacity,
} from 'react-native';

import {
 BookOpen,
 MessageCircle,
 Send,
 ChevronRight,
} from 'lucide-react-native';

const categories = [
 {
 id: 1,
 title: 'Базовые слова',
 description: 'Первые слова на каждый день',
 count: '5 слов',
 Icon: BookOpen,
 },
 {
 id: 2,
 title: 'Приветствия',
 description: 'Знакомство и короткие диалоги',
 count: '12 слов',
 Icon: MessageCircle,
 },
 {
 id: 3,
 title: 'Путешествия',
 description: 'В аэропорту, отеле и городе',
 count: '18 слов',
 Icon: Send,
 },
];

export default function CardsPage({ navigation }) {
 return (
 <ScrollView
 style={styles.container}
 contentContainerStyle={styles.content}
 showsVerticalScrollIndicator={false}
 >
 <Text style={styles.title}>Карточки</Text>

 {/* Подборка дня */}
<TouchableOpacity style={styles.dailyCard} activeOpacity={0.75}
  onPress={() => navigation.navigate('Learning', {
    categoryId: 1, categoryTitle: categories[0].title,
  })}>
 <View style={styles.dailyHeader}>
 <Text style={styles.dailyLabel}>Подборка дня</Text>

 <View style={styles.countBadge}>
 <Text style={styles.countBadgeText}>5 слов</Text>
 </View>
 </View>

 <Text style={styles.dailyTitle}>
 Начните с базовых слов
 </Text>

 <Text style={styles.dailyDescription}>
 Пять знакомых ситуаций, чтобы начать говорить по-английски.
 </Text>
 </TouchableOpacity>

 {/* Все наборы */}
 <View style={styles.sectionHeader}>
 <Text style={styles.sectionTitle}>Все наборы</Text>
 <Text style={styles.sectionCount}>3 набора</Text>
 </View>

 {categories.map((category) => {
 const Icon = category.Icon;

 return (
 <TouchableOpacity
 onPress={() => navigation.navigate('Learning', {
  categoryId: category.id,
  categoryTitle: category.title,
})}
 key={category.id}
 style={styles.categoryCard}
 activeOpacity={0.75}
 >
 <View style={styles.iconBox}>
 <Icon
 size={22}
 color="#4055B8"
 strokeWidth={1.8}
 />
 </View>

 <View style={styles.categoryInfo}>
 <Text style={styles.categoryTitle}>
 {category.title}
 </Text>

 <Text style={styles.categoryDescription}>
 {category.description}
 </Text>

 <Text style={styles.categoryCount}>
 {category.count}
 </Text>
 </View>

 <ChevronRight
 size={20}
 color="#9295A3"
 strokeWidth={1.8}
 />
 
 </TouchableOpacity>
 );
 })}
 </ScrollView>
 );
}

const styles = StyleSheet.create({
 container: {
 flex: 1,
 backgroundColor: '#F8F9FC',
 },

 content: {
 paddingHorizontal: 24,
 paddingTop: 24,
 paddingBottom: 30,
 },

 title: {
 fontSize: 28,
 fontWeight: '500',
 color: '#30313A',
 textAlign: 'center',
 marginBottom: 38,
 },

 dailyCard: {
 backgroundColor: '#EEF1F7',
 borderWidth: 1,
 borderColor: '#D9DFEA',
 borderRadius: 18,
 padding: 18,
 marginBottom: 20,
 },

 dailyHeader: {
 flexDirection: 'row',
 justifyContent: 'space-between',
 alignItems: 'center',
 marginBottom: 12,
 },

 dailyLabel: {
 fontSize: 15,
 fontWeight: '600',
 color: '#41475B',
 },

 countBadge: {
 backgroundColor: '#DDE2F0',
 paddingHorizontal: 9,
 paddingVertical: 4,
 borderRadius: 7,
 },

 countBadgeText: {
 fontSize: 13,
 fontWeight: '600',
 color: '#41475B',
 },

 dailyTitle: {
 fontSize: 23,
 lineHeight: 30,
 fontWeight: '700',
 color: '#343B5C',
 marginBottom: 10,
 },

 dailyDescription: {
 fontSize: 16,
 lineHeight: 22,
 color: '#555967',
 },

 sectionHeader: {
 flexDirection: 'row',
 alignItems: 'center',
 justifyContent: 'space-between',
 marginBottom: 17,
 marginTop: 2,
 },

 sectionTitle: {
 fontSize: 20,
 fontWeight: '700',
 color: '#30313A',
 },

 sectionCount: {
 fontSize: 14,
 color: '#777B88',
 },

 categoryCard: {
 minHeight: 112,
 backgroundColor: '#F0F1F5',
 borderWidth: 1,
 borderColor: '#E1E2E8',
 borderRadius: 17,
 paddingHorizontal: 13,
 paddingVertical: 15,
 marginBottom: 14,
 flexDirection: 'row',
 alignItems: 'center',
 },

 iconBox: {
 width: 48,
 height: 48,
 borderRadius: 13,
 backgroundColor: '#E4E8F5',
 alignItems: 'center',
 justifyContent: 'center',
 marginRight: 13,
 },

 categoryInfo: {
 flex: 1,
 paddingRight: 5,
 },

 categoryTitle: {
 fontSize: 17,
 fontWeight: '700',
 color: '#343641',
 marginBottom: 3,
 },

 categoryDescription: {
 fontSize: 14,
 lineHeight: 18,
 color: '#777B88',
 },

 categoryCount: {
 fontSize: 13,
 color: '#4055B8',
 fontWeight: '600',
 marginTop: 4,
 },
});