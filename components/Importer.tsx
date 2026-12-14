//Copyright 2024 Jonathan Hilliard

import React, {isValidElement, useContext, useEffect, useState} from 'react';
import {
  FlatList,
  Switch,
  View,
  TouchableHighlight,
} from 'react-native';

import {
  Text,
  SubText,
  TextInput,
  DeleteButton,
  ButtonText,
  SMarginView,
  RowView,
  SubBoldText,
  BgView
} from '../Style.tsx'
import { Button } from '../simple_components/Button.tsx'
import itemSort from '../itemSort.tsx'
import {Picker} from '@react-native-picker/picker';
import Fuse, {FuseResult} from 'fuse.js';
import OnlineDB from '../OnlineDB.tsx';
import {MaterialCommunityIcons as Icon} from '@expo/vector-icons'

const standardTuneAttrs = new Map<string, string>([
  ["title", "Title"],
  ["alternative_title", "Alternative Title"],
  ["form", "Form"],
  //  ["bio", "Bio"],
  ["year", "Year"],
]);
const standardComposersAttrs = new Map<string, string>([
  ["name", "Name"],
  ["birth", "Birth"],
  ["death", "Death"],
]);

import { Status, composer, standard, standard_composer, tune_draft } from '../types.ts';
import dateDisplay from '../textconverters/dateDisplay.tsx';
import TuneDraftContext from '../contexts/TuneDraftContext.ts';
import {AxiosError, AxiosResponse, isAxiosError} from 'axios';
import ComposerDraftContext from '../contexts/ComposerDraftContext.ts';
import {useQuery, useRealm} from '@realm/react';
import Composer from '../model/Composer.ts';
import Tune from '../model/Tune.ts';
import {useNavigation} from '@react-navigation/native';
import ResponseHandler from '../services/ResponseHandler.ts';
import ResponseBox from './ResponseBox.tsx';
import {useTheme} from 'styled-components';
import {BSON} from 'realm';

const tuneFuseOptions = { // For finetuning the search algorithm
	// isCaseSensitive: false,
	// includeScore: false,
	// shouldSort: true,
	// includeMatches: false,
	// findAllMatches: false,
	// minMatchCharLength: 1,
	// location: 0,
	// threshold: 0.6,
	// distance: 100,
	// useExtendedSearch: false,
	// ignoreLocation: false,
	// ignoreFieldNorm: false,
	// fieldNormWeight: 1,
	keys: [
    "title",
    "Composers.name"
	]
};
const composerFuseOptions = { // For finetuning the search algorithm
	// isCaseSensitive: false,
	// includeScore: false,
	// shouldSort: true,
	// includeMatches: false,
	// findAllMatches: false,
	// minMatchCharLength: 1,
	// location: 0,
	// threshold: 0.6,
	// distance: 100,
	// useExtendedSearch: false,
	// ignoreLocation: false,
	// ignoreFieldNorm: false,
	// fieldNormWeight: 1,
	keys: [
    "name",
	]
};

function prettyPrint(object: unknown): string{
  if (typeof object == "string") return object as string;
  if (typeof object == "number") return JSON.stringify(object);
  if (Array.isArray(object)) return object.join(", ");
  if (object instanceof Date) return dateDisplay(object);
  return "(Empty)";
}
const statusTextMap = new Map([
  [Status.Waiting, "Connecting to the server! Please wait."],
  [Status.Failed, 'Connection failed, press the button below to try again. Your internet or the server may be down. Email jhilla@jhilla.org if you believe the server is down. If the server is down, then tunetracker.jhilla.org should also be down!'],
  [Status.Complete, "Connection complete, but something is wrong."]
])
function StandardComposerDetails({
  std,
  importFn
}: {
  std: standard_composer,
  importFn: Function
}){
  return(
    <SMarginView>
      <RowView>
        <SubBoldText>Bio: </SubBoldText>
        <SubText>{std.bio}</SubText>
      </RowView>
      <RowView>
        <SubBoldText>Birthday: </SubBoldText>
        <SubText>{dateDisplay(std.birth)}</SubText>
      </RowView>
      <RowView>
        <SubBoldText>Date of death: </SubBoldText>
        <SubText>{dateDisplay(std.death)}</SubText>
      </RowView>
      <Button text='Import' onPress={() => {importFn(std)}}/>
    </SMarginView>
  )
}
function StandardDetails({
  std,
  importFn
}: {
  std: standard,
  importFn: Function
}){
  return(
    <SMarginView>
      <RowView>
        <SubBoldText>Alternative title: </SubBoldText>
        <SubText>{std.alternative_title}</SubText>
      </RowView>
      <RowView>
        <SubBoldText>Year: </SubBoldText>
        <SubText>{std.year}</SubText>
      </RowView>
      <RowView>
        <SubBoldText>Form: </SubBoldText>
        <SubText>{std.form}</SubText>
      </RowView>
      <RowView>
        <SubBoldText>Bio: </SubBoldText>
        <SubText>{std.bio}</SubText>
      </RowView>
      <Button text='Import' onPress={() => {importFn(std)}}/>
    </SMarginView>
  )
}
function StandardRender({
  item,
  importFn,
  separators,
  selectedAttr,
  isComposer,
  selected,
  setSelected,
  selectMode,
  setSelectMode
}:{
  item: standard | standard_composer,
  importFn: Function,
  separators: any,
  selectedAttr: keyof (standard & standard_composer),
  isComposer: boolean,
  selected: number[],
  setSelected: Function,
  selectMode: boolean,
  setSelectMode: Function
}){
  let text = "";
  let subtext = "";
  const [detailsShown, setDetailsShown] = useState(false);
  if(isComposer){
    const comp = item as standard_composer;
    text = comp.name;
    if(selectedAttr !== "name" as keyof standard_composer){
      subtext = prettyPrint(comp[selectedAttr as keyof standard_composer])
    }else{
      subtext = dateDisplay(comp["birth"])
    }
    return (
      <TouchableHighlight
        key={comp.name}
        onPress={() => {
          if(!selectMode){
            setDetailsShown(!detailsShown);
          }
        }}
        onLongPress={() => {
          if(selectMode){
            setSelectMode(false);
          }else{
            importFn(item);
          }
        }}
        onShowUnderlay={separators.highlight}
        onHideUnderlay={separators.unhighlight}>
        <BgView style={{padding: 8}}>
          <Text>{text}</Text>
          <SubText>{subtext}</SubText>
          {
            detailsShown &&
            <StandardComposerDetails std={comp} importFn={importFn}/>
          }
        </BgView>
      </TouchableHighlight>
    )
  }else{
    const stand = item as standard;
    text = stand.title;
    const isSelected = selectMode && selected.some(id => id === item.id);
    const theme = useTheme();
    if(selectedAttr !== "title" as keyof standard){
      subtext = prettyPrint(stand[selectedAttr as keyof standard])
    }else{
      if(stand["Composers"]){
        subtext = prettyPrint(stand["Composers"].map(comp => comp.name).join(", "));
      }else{
        subtext = "(No composers listed)"
      }
    }
    return (
      <TouchableHighlight
        key={stand.title}
        onPress={() => {
          if(!selectMode){
            setDetailsShown(!detailsShown);
          }else{
            if(selected.includes(stand.id)){
              setSelected(selected.filter(val => val !== stand.id));
            }else{
              setSelected(selected.concat(stand.id))
            }
          }
        }}
        onLongPress={() => {
          if(selectMode){
            setSelectMode(false);
          }else{
            importFn(item);
          }
        }}
        onShowUnderlay={separators.highlight}
        onHideUnderlay={separators.unhighlight}>
        <BgView style={{padding: 8, backgroundColor: isSelected ? theme.panelBg : theme.bg}}>
          <Text>{text}</Text>
          <SubText>{subtext}</SubText>
          {
            !selectMode && detailsShown &&
            <StandardDetails std={stand} importFn={importFn}/>
          }
        </BgView>
      </TouchableHighlight>
    )
  }
}

function ImporterHeader({
  listReversed,
  setListReversed,
  updateSelectedAttr,
  setSearch,
  importingId,
  importingComposers,
  suggestTuneSubmission,
  selectMode,
  setSelectMode,
  importAll
}: {
  listReversed: boolean | undefined,
  setListReversed: Function,
  updateSelectedAttr: Function,
  setSearch: Function,
  importingId: boolean,
  importingComposers: boolean,
  suggestTuneSubmission: boolean,
  selectMode: boolean,
  setSelectMode: Function,
  importAll: Function
}){
  const standardAttrs = importingComposers ? standardComposersAttrs : standardTuneAttrs;
  const dbDispatch = useContext(OnlineDB.DbDispatchContext);
  const selectedAttrItems = Array.from(standardAttrs.entries())
    .map((x) => {return {label: x[1], value: x[0]}});
  const [createOnlineItemExpanded, setCreateOnlineItemExpanded] = useState(false);
  //This is the craziest syntax I have ever seen
  const {td: currentTune, setTd: setCurrentTune, updateTd: updateCurrentTune} = useContext(TuneDraftContext);
  const {cd: currentComposer, setCd: setCurrentComposer, updateCd: updateCurrentComposer} = useContext(ComposerDraftContext);
  const [submissionResult, setSubmissionResult] = useState("");
  const [errorPresent, setErrorPresent] = useState(false);
  const navigation = useNavigation();
  const theme = useTheme();
  return(
    <View style={{backgroundColor: theme.panelBg}}>
      <TextInput
        placeholder={"Search"}
        placeholderTextColor={theme.text}
        onChangeText={(text) => setSearch(text)}
      />
    <View style={{flexDirection: 'row', alignItems: 'center'}}>
      <View style={{flex: 2}}>
        <Picker
          onValueChange={(value) => updateSelectedAttr(value)}
          itemStyle={{color: theme.text}}
        >
          {
            (selectedAttrItems).map(
              (attrPair) => 
              <Picker.Item label={attrPair.label} value={attrPair.value} key={attrPair.value}
                style={{color: theme.text, backgroundColor: theme.panelBg, fontSize: 20, fontWeight: 200}}
              />
              )
          }
        </Picker>
      </View>
      <Button
        onPress={() => {
          setListReversed(!listReversed);
        }}
        style={{
          flex: 1,
            backgroundColor: !listReversed
            ? "darkgreen"
            : "darkred",
        }}
        iconName={listReversed ? "sort-descending" : "sort-ascending"}
      />
    </View>
    <SubText>If you already saved/connected to the {importingComposers ? "composer" : "tune"} you're searching for, it won't be available here.</SubText>
    {
      importingId &&
      <View>
        <Button
          onPress={() => setCreateOnlineItemExpanded(!createOnlineItemExpanded)}
          text={
            createOnlineItemExpanded ?
            "(Collapse)"
            :
            `Can't find my ${importingComposers ? "composer" : "tune"} below`
          }
        />
      {
        createOnlineItemExpanded &&
        <View>
          {
            suggestTuneSubmission ?
            <View>
              <SubText>This search doesn't seem to match well with any {importingComposers ? "composer" : "tune"} from our database. You can submit your draft below. After it is reviewed and accepted, it will be added to the database for everyone to use!</SubText>
              <ResponseBox result={submissionResult} isError={errorPresent}/>
              <Button
                style={{backgroundColor: (submissionResult !== "") ? "#444" : "cadetblue"}}
                onPress={() => {
                  submit();
                  //TODO: Move tune conversion to OnlineDB here and in Compare.tsx
                  function submit(first=true){
                    if(submissionResult === ""){
                      if(!importingComposers){
                        if(!currentTune || !currentTune.title){
                          console.error("No title in the tune!");
                          return;
                        }
                        const copyToSend = {
                          title: currentTune.title,
                          alternative_title: currentTune.alternativeTitle,
                          //id: currentTune.id,
                          form: currentTune.form,
                          bio: currentTune.bio,
                          composers: !currentTune.composers ? undefined : currentTune.composers.map(comp => {
                            console.log(comp);
                            if("dbId" in comp){
                              return comp["dbId"]
                            }
                            return comp.id;
                          })
                                  };
                        ResponseHandler(
                          OnlineDB.createTuneDraft(copyToSend),
                          (res) => {return `Successfully submitted your draft of ${res.data.title}`},
                          submit,
                          first,
                          navigation,
                          dbDispatch
                        ).then(res => {
                          setSubmissionResult(res.result);
                          setErrorPresent(res.isError);
                          if(!res.isError){
                            updateCurrentTune("dbDraftId", res.data.data.id);
                          }
                        })
                      }else{
                        if(!currentComposer || !currentComposer.name){
                          console.error("No name in the composer!");
                          return;
                        }
                        const copyToSend = {
                          name: currentComposer.name,
                          bio: currentComposer.bio,
                          birth: currentComposer.birth,
                          death: currentComposer.death
                        }
                          ResponseHandler(
                            OnlineDB.createComposerDraft(copyToSend),
                            (res) => {return `Successfully submitted your draft of ${res.data.name}`},
                            submit,
                            first,
                            navigation,
                            dbDispatch
                          ).then(res => {
                            setSubmissionResult(res.result);
                            setErrorPresent(res.isError);
                          })
                      }
                    }
                  }
                }}
                text={submissionResult !== "" ?
                  "(Tune already submitted)"
                  :
                  `Upload your ${importingComposers ? "composer" : "tune"}`
                }
            />
            </View>
            :
            <View>
              <SubText>You have very similar search results, or you haven't searched yet. We suggest searching for the Tune and connecting to it before submitting your copy; you can still suggest your changes after you connect to our version. Otherwise, tap below if you're sure you want to send your copy to our server for review.</SubText>
              <Button
                onPress={() => {
                  //TODO: remove, it's obsolete
                  OnlineDB.createTuneDraft(currentTune);
                  navigation.goBack();
                }}
                text='Submit your Tune to TuneTracker'
              />
            </View>
          }
        </View>
      }
    </View>
  }
    {
      !importingId && 
      <View>
        <RowView style={{padding:0, margin:0, gap:0, borderColor: "green", borderWidth: 1}}>
          <Button style={{margin:0,flex:1, padding:0, borderTopRightRadius:0, borderBottomRightRadius:0, backgroundColor: !selectMode ? theme.on : theme.off}} text="Add One Tune" onPress={function(){setSelectMode(false)}}/>
          <Button style={{margin:0, padding:0, flex:1, borderTopLeftRadius:0, borderBottomLeftRadius:0, backgroundColor: selectMode ? theme.on : theme.off}} text="Add Many Tunes" onPress={function(){setSelectMode(true)}}/>
        </RowView>
        {
          selectMode &&
          <Button style={{flex:1}} text='Import selected' onPress={() => {
            importAll();
          }}/>
        }
      </View>
    }
  <DeleteButton onPress={() => navigation.goBack()}>
    <ButtonText>Cancel import</ButtonText>
  </DeleteButton>
</View>
  );
}

export default function Importer({
  importFn,
  importingId,
  importingComposers
}: {
  importFn: Function,
  importingId: boolean,
  importingComposers: boolean
}){
  const dbState = useContext(OnlineDB.DbStateContext);
  const dbStatus = useContext(OnlineDB.DbStateContext).status;
  const dbDispatch = useContext(OnlineDB.DbDispatchContext);
  useEffect(() => {
  }, []);
  const composerQuery = useQuery(Composer);
  const tuneQuery = useQuery(Tune);
  const [listReversed, setListReversed] = useState(false);
  const [selectedAttr, updateSelectedAttr] = useState(importingComposers ? "name" : "title");
  const [search, setSearch] = useState("");
  let standards = importingComposers ? dbState.composers : dbState.standards;

  let displayStandards = standards;
  let suggestTuneSubmission = false;
  const fuse = importingComposers ?
    new Fuse<standard_composer>(standards as standard_composer[], composerFuseOptions) 
    : new Fuse<standard>(standards as standard[], tuneFuseOptions);
  let searchResults: FuseResult<standard | standard_composer>[] = []
  const navigation = useNavigation();
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState([] as number[]);

  //For use in Header
  function importAll(){
    for(const id of selected){
      const standard = displayStandards.find(stand => stand.id === id);
      console.log("Importing standard:");
      console.log(standard);
      importFn(standard, true);
    }
    navigation.goBack();
  }

  if(search === ""){
    itemSort(displayStandards, selectedAttr, listReversed);
  }else{
    searchResults = fuse.search(search);
    displayStandards = searchResults
      .map(function(value){
        return value.item;
      });
  }
  if(importingComposers){
    displayStandards = displayStandards.filter(standard => {
      return !composerQuery.some(C => C.dbId === standard.id);
    })
  }else{
    displayStandards = displayStandards.filter(standard => {
      return !tuneQuery.some(T => T.dbId === standard.id);
    })
  }
  if(selectMode){
    const tmpSelected = displayStandards.filter(val => selected.includes(val.id))
    const deselected = displayStandards.filter(val => !selected.includes(val.id))
    displayStandards = [...tmpSelected, ...deselected]
  }

  suggestTuneSubmission = false;
  if(!searchResults || !searchResults[0]){
    suggestTuneSubmission = true;
  }
  else if(searchResults[0].score && searchResults[0].score > 0.6){
    suggestTuneSubmission = true;
  }
  return (
    (standards.length || dbStatus === Status.Complete) ?
    <FlatList
      data={displayStandards}
      extraData={selectedAttr}
      ListHeaderComponent={
        <ImporterHeader listReversed={listReversed}
          setListReversed={setListReversed}
          updateSelectedAttr={updateSelectedAttr}
          importingId={importingId}
          importingComposers={importingComposers}
          suggestTuneSubmission={suggestTuneSubmission}
          setSearch={setSearch}
          selectMode={selectMode}
          setSelectMode={setSelectMode}
          importAll={importAll}
        />
      }
      renderItem={({item, index, separators}) => {
        return (
          <StandardRender item={item} importFn={importFn} separators={separators} selectedAttr={selectedAttr as keyof (standard & standard_composer)} isComposer={importingComposers} selectMode={selectMode} setSelectMode={setSelectMode} selected={selected} setSelected={setSelected}/>
        )
      }
    }
  />
  : <View style={{flex: 1, display: "flex", justifyContent: "center", alignItems: "center"}}>
    <BgView>
      <SMarginView>
        <SubText>{statusTextMap.get(dbStatus)}</SubText>
      </SMarginView>
      {
        dbStatus === Status.Failed &&
        <Button onPress={() => {OnlineDB.updateDispatch(dbDispatch)}} text='Retry'/>
      }
      <DeleteButton onPress={() => {navigation.goBack()}}><ButtonText>Cancel import</ButtonText></DeleteButton>
    </BgView>
    </View>
  );
}
