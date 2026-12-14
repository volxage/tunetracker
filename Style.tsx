
// Copyright 2024 Jonathan Hilliard
import {Picker} from '@react-native-picker/picker';
import {PixelRatio} from 'react-native';
import styled from 'styled-components/native'

const minButtonSize = PixelRatio.getPixelSizeForLayoutSize(24);
const fontScale = PixelRatio.getFontScale();
export const ThemedButton = styled.Pressable`
  padding-vertical: 6px;
  border-radius: 12px;
  elevation: 0;
  background-color: ${({ theme }) => theme.defaultButton};
  margin: 4px;
  min-height: ${minButtonSize}px;
  min-length: ${minButtonSize}px;
  justify-content: center;
`
export const DeleteButton = styled.Pressable`
  padding-vertical: 6px;
  border-radius: 12px;
  elevation: 0;
  font-size: 20px;
  background-color: ${({ theme }) => theme.delete};
  margin: 4px;
  
  min-height: ${minButtonSize}px;
  min-length: ${minButtonSize}px;
  justifyContent: center;
`
export const Title = styled.Text`
  font-size: 30px;
  color: ${({ theme }) => theme.text};
  text-align: center;
  font-family: ${({ theme }) => theme.fonts?.regular ?? "XMind_400Regular"};
`
  //font-weight: 500;
export const Text = styled.Text`
  font-size: 24px;
  color: ${({ theme }) => theme.text};
  font-family: ${({ theme }) => theme.fonts?.regular ?? "XMind_400Regular"};
`;
export const SubText = styled.Text`
  font-size: ${fontScale * 20}px;
  color: ${({ theme }) => theme.text};
  font-family: ${({ theme }) => theme.fonts?.thin ?? "XMind_200ExtraLight"};

`;
export const SubBoldText = styled.Text`
  font-size: ${fontScale * 20}px;
  color: ${({ theme }) => theme.text};
  font-weight: 350;
`;
export const SubDimText = styled.Text`
  font-size: ${fontScale * 20}px;
  color: ${({ theme }) => theme.detailText};
  font-weight: 200;
`;
export const ButtonText = styled.Text`
  font-size: ${20 * fontScale}px;
  color: ${({ theme }) => theme.text};
  font-weight: 500;
  text-align: center;
  font-family: ${({ theme }) => theme.fonts?.regular ?? "XMind_400Regular"};
`
export const TextInput = styled.TextInput`
  font-size: ${fontScale * 20}px;
  font-size: 20px;
  color: ${({ theme }) => theme.text};
  padding: 16px;
  min-height: ${minButtonSize}px;
  min-length: ${minButtonSize}px;
  font-family: ${({ theme }) => theme.fonts?.regular ?? "XMind_400Regular"};
`;
export const BgView = styled.View`
  background-color: ${({ theme }) =>  theme.bg};
`
export const SMarginView = styled.View`
  background-color: ${({ theme }) => theme.bg};
  margin: 16px;
`;
export const SafeBgView = styled.SafeAreaView`
  background-color: ${({ theme }) => theme.bg};
  flex:1
`
export const PanelView = styled.View`
  background-color: ${({theme}) => theme.panelBg};
`
export const RowView = styled.View`
  flex-direction: row;
`;

