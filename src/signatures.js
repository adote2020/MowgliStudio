// Signatures relevées dans les deux références Skyhigh (liens dans catalog.js).
export default `Append STRING,STRING STRING
ArrayAppend JSON,JSON JSON
At STRING,NUMBER STRING
Compress.Deflate DATAREF DATAREF
Compress.Deflate DATAREF,NUMBER DATAREF
Compress.Deflate STRING STRING
Compress.Deflate STRING,NUMBER STRING
Compress.GUnzip DATAREF DATAREF
Compress.GUnzip STRING STRING
Compress.GZip DATAREF DATAREF
Compress.GZip DATAREF,NUMBER DATAREF
Compress.GZip STRING STRING
Compress.GZip STRING,NUMBER STRING
Compress.Inflate DATAREF DATAREF
Compress.Inflate STRING STRING
Contains RegExJSi.List,RegExJSi BOOLEAN
Contains UCE.FileTransferControlList,STRING,MediaType BOOLEAN
Contains UCE.FileTransferControlList,STRING,VECTOR<MediaType> BOOLEAN
Contains VECTOR<MediaType>,MediaType BOOLEAN
Contains VECTOR<MWG.HostAndCertificate>,MWG.HostAndCertificate BOOLEAN
Contains VECTOR<MWG.UrlCategory>,MWG.UrlCategory BOOLEAN
Contains VECTOR<Net.IP>,Net.IP BOOLEAN
Contains VECTOR<Net.IPRange>,Net.IPRange BOOLEAN
Contains VECTOR<Net.IPRange>,VECTOR<Net.IP> BOOLEAN
Contains VECTOR<NUMBER>,NUMBER BOOLEAN
Contains VECTOR<STRING>,STRING BOOLEAN
Contains VECTOR<YouTubeVideoCategory>,YouTubeVideoCategory BOOLEAN
ContainsAll VECTOR<Net.IPRange>,VECTOR<Net.IP> BOOLEAN
ContainsCaseInsensitive VECTOR<STRING>,STRING BOOLEAN
ContainsMatch VECTOR<MediaType>,RegExJSi BOOLEAN
ContainsMatch VECTOR<STRING>,RegExJSi BOOLEAN
ContainsNone VECTOR<Net.IPRange>,VECTOR<Net.IP> BOOLEAN
CreateMapStringToString  MAP<STRING,STRING>
Cryptography.CreateRandomBytes NUMBER DATAREF
Cryptography.CreateRandomBytesAsBase64String NUMBER STRING
Cryptography.CreateRandomBytesAsBase64URLString NUMBER STRING
Cryptography.CreateRandomBytesAsString NUMBER STRING
Cryptography.CreateRandomUUID  STRING
Cryptography.DataRefDecrypt STRING,DATAREF,STRING DATAREF
Cryptography.Decrypt STRING,DATAREF,STRING STRING
Cryptography.Encrypt STRING,DATAREF,STRING DATAREF
Cryptography.Encrypt STRING,STRING,STRING DATAREF
Cryptography.Hash STRING,DATAREF DATAREF
Cryptography.Hash STRING,STRING DATAREF
Cryptography.HMAC STRING,STRING,DATAREF DATAREF
Cryptography.HMAC STRING,STRING,STRING DATAREF
DateTime.DateToString STRING STRING
DateTime.DayOfMonth  NUMBER
DateTime.DayOfWeek  NUMBER
DateTime.DayOfYear  NUMBER
DateTime.GetLocalTimezoneOffset  NUMBER
DateTime.Hour  NUMBER
DateTime.IsInRangeISO STRING,STRING BOOLEAN
DateTime.Minute  NUMBER
DateTime.MonthNumber  NUMBER
DateTime.Second  NUMBER
DateTime.TimeIsInRange STRING BOOLEAN
DateTime.TimestampToGMTString NUMBER STRING
DateTime.TimestampToISOString NUMBER STRING
DateTime.TimeToString STRING STRING
DateTime.ToGMTString  STRING
DateTime.ToISOString  STRING
DateTime.ToISOStringWithMs  STRING
DateTime.ToNumber  NUMBER
DateTime.ToString STRING STRING
DateTime.ToWebReporterString  STRING
DateTime.Year  NUMBER
DateTime.YearTwoDigits  STRING
DLP.DLPServiceCallCount DLP.Classifier NUMBER
DLP.HasAtLeast DLP.IncidentCollector,NUMBER BOOLEAN
DLP.LocationMatch DLP.Classifier,DLP.Classification,NUMBER BOOLEAN
DLP.Match DLP.Classifier,DLP.Classification BOOLEAN
DLP.ScanAttachments  NUMBER
DLP.ScanEverywhere  NUMBER
DLP.ScanHeaders  NUMBER
DLP.SeverityCritical  NUMBER
DLP.SeverityInfo  NUMBER
DLP.SeverityMajor  NUMBER
DLP.SeverityMinor  NUMBER
DLP.SeverityWarning  NUMBER
DLP.StartRoutine DLP.Classifier,STRING DLP.IncidentCollector
Encoding.Base64Decode STRING STRING
Encoding.Base64Encode DATAREF STRING
Encoding.Base64Encode STRING STRING
Encoding.Base64URLDecode STRING STRING
Encoding.Base64URLEncode DATAREF STRING
Encoding.Base64URLEncode STRING STRING
Encoding.DataRefBase64Decode STRING DATAREF
Encoding.DataRefBase64URLDecode STRING DATAREF
Encoding.DataRefHexDecode STRING DATAREF
Encoding.HexDecode STRING STRING
Encoding.HexEncode DATAREF STRING
Encoding.HexEncode STRING STRING
Encoding.URLDecode STRING STRING
Encoding.URLEncode STRING STRING
EndsWith STRING,STRING BOOLEAN
EndsWithCaseInsensitive STRING,STRING BOOLEAN
EqualsCaseInsensitive STRING,STRING BOOLEAN
Erase STRING,NUMBER STRING
Erase STRING,NUMBER,NUMBER STRING
EraseAll STRING,STRING STRING
Error.Message  STRING
Error.Severity  NUMBER
EscapeHTML STRING STRING
EscapeJSON STRING STRING
Find RegExJSi.List,RegExJSi NUMBER
Find STRING,NUMBER,STRING NUMBER
Find STRING,STRING NUMBER
Find VECTOR<STRING>,RegExJSi NUMBER
FindCaseInsensitive STRING,NUMBER,STRING NUMBER
FindCaseInsensitive STRING,STRING NUMBER
FindFirstOf STRING,STRING NUMBER
FindFirstOf STRING,STRING,NUMBER NUMBER
FindLast STRING,STRING NUMBER
FindLast STRING,STRING,NUMBER NUMBER
FindLastOf STRING,STRING NUMBER
FindLastOf STRING,STRING,NUMBER NUMBER
FindWildCardMatch VECTOR<STRING>,STRING NUMBER
Get MAP<STRING,STRING>,STRING STRING
Get RegExJSi.List,NUMBER RegExJSi
GetKeys MAP<STRING,STRING> VECTOR<STRING>
GetRange RegExJSi.List,NUMBER,NUMBER RegExJSi.List
GetRange VECTOR<MediaType>,NUMBER,NUMBER VECTOR<MediaType>
GetRange VECTOR<MWG.ApplicationCategoryType>,NUMBER,NUMBER VECTOR<MWG.ApplicationCategoryType>
GetRange VECTOR<MWG.ApplicationType>,NUMBER,NUMBER VECTOR<MWG.ApplicationType>
GetRange VECTOR<MWG.HostAndCertificate>,NUMBER,NUMBER VECTOR<MWG.HostAndCertificate>
GetRange VECTOR<MWG.UrlCategory>,NUMBER,NUMBER VECTOR<MWG.UrlCategory>
GetRange VECTOR<Net.IP>,NUMBER,NUMBER VECTOR<Net.IP>
GetRange VECTOR<Net.IPRange>,NUMBER,NUMBER VECTOR<Net.IPRange>
GetRange VECTOR<NUMBER>,NUMBER,NUMBER VECTOR<NUMBER>
GetRange VECTOR<STRING>,NUMBER,NUMBER VECTOR<STRING>
GetType JSON STRING
HasKey MAP<STRING,STRING>,STRING BOOLEAN
InitialTrigger  STRING
Insert RegExJSi.List,RegExJSi,NUMBER RegExJSi.List
Insert STRING,NUMBER,STRING STRING
Insert VECTOR<MediaType>,MediaType,NUMBER VECTOR<MediaType>
Insert VECTOR<MWG.ApplicationCategoryType>,MWG.ApplicationCategoryType,NUMBER VECTOR<MWG.ApplicationCategoryType>
Insert VECTOR<MWG.ApplicationType>,MWG.ApplicationType,NUMBER VECTOR<MWG.ApplicationType>
Insert VECTOR<MWG.HostAndCertificate>,MWG.HostAndCertificate,NUMBER VECTOR<MWG.HostAndCertificate>
Insert VECTOR<MWG.UrlCategory>,MWG.UrlCategory,NUMBER VECTOR<MWG.UrlCategory>
Insert VECTOR<NUMBER>,NUMBER,NUMBER VECTOR<NUMBER>
Insert VECTOR<STRING>,STRING,NUMBER VECTOR<STRING>
IsDisjoined RegExJSi.List,RegExJSi.List BOOLEAN
IsDisjoined VECTOR<MediaType>,VECTOR<MediaType> BOOLEAN
IsDisjoined VECTOR<MWG.HostAndCertificate>,VECTOR<MWG.HostAndCertificate> BOOLEAN
IsDisjoined VECTOR<MWG.UrlCategory>,VECTOR<MWG.UrlCategory> BOOLEAN
IsDisjoined VECTOR<Net.IP>,VECTOR<Net.IP> BOOLEAN
IsDisjoined VECTOR<Net.IPRange>,VECTOR<Net.IPRange> BOOLEAN
IsDisjoined VECTOR<NUMBER>,VECTOR<NUMBER> BOOLEAN
IsDisjoined VECTOR<STRING>,VECTOR<STRING> BOOLEAN
IsDisjoinedCaseInsensitive VECTOR<STRING>,VECTOR<STRING> BOOLEAN
IsEmpty STRING BOOLEAN
IsSubSet RegExJSi.List,RegExJSi.List BOOLEAN
IsSubSet VECTOR<MediaType>,VECTOR<MediaType> BOOLEAN
IsSubSet VECTOR<MWG.HostAndCertificate>,VECTOR<MWG.HostAndCertificate> BOOLEAN
IsSubSet VECTOR<MWG.UrlCategory>,VECTOR<MWG.UrlCategory> BOOLEAN
IsSubSet VECTOR<Net.IP>,VECTOR<Net.IP> BOOLEAN
IsSubSet VECTOR<Net.IPRange>,VECTOR<Net.IPRange> BOOLEAN
IsSubSet VECTOR<NUMBER>,VECTOR<NUMBER> BOOLEAN
IsSubSet VECTOR<STRING>,VECTOR<STRING> BOOLEAN
IsSubSetCaseInsensitive VECTOR<STRING>,VECTOR<STRING> BOOLEAN
Join RegExJSi.List,RegExJSi.List RegExJSi.List
Join VECTOR<MediaType>,VECTOR<MediaType> VECTOR<MediaType>
Join VECTOR<MWG.ApplicationCategoryType>,VECTOR<MWG.ApplicationCategoryType> VECTOR<MWG.ApplicationCategoryType>
Join VECTOR<MWG.ApplicationType>,VECTOR<MWG.ApplicationType> VECTOR<MWG.ApplicationType>
Join VECTOR<MWG.HostAndCertificate>,VECTOR<MWG.HostAndCertificate> VECTOR<MWG.HostAndCertificate>
Join VECTOR<MWG.UrlCategory>,VECTOR<MWG.UrlCategory> VECTOR<MWG.UrlCategory>
Join VECTOR<Net.IP>,VECTOR<Net.IP> VECTOR<Net.IP>
Join VECTOR<Net.IPRange>,VECTOR<Net.IPRange> VECTOR<Net.IPRange>
Join VECTOR<NUMBER>,VECTOR<NUMBER> VECTOR<NUMBER>
Join VECTOR<STRING>,STRING STRING
Join VECTOR<STRING>,VECTOR<STRING> VECTOR<STRING>
JSON.ArrayAppend JSON,BOOLEAN JSON
JSON.ArrayAppend JSON,JSON JSON
JSON.ArrayAppend JSON,NUMBER JSON
JSON.ArrayAppend JSON,STRING JSON
JSON.ArrayInsertAt JSON,NUMBER,JSON JSON
JSON.ArrayRemove JSON,NUMBER JSON
JSON.ArrayReplaceAt JSON,NUMBER,JSON JSON
JSON.AsBool JSON BOOLEAN
JSON.AsDouble JSON NUMBER
JSON.AsInt64 JSON NUMBER
JSON.AsNumber JSON NUMBER
JSON.AsString JSON STRING
JSON.At JSON,NUMBER JSON
JSON.CreateEmptyArray  JSON
JSON.CreateEmptyObject  JSON
JSON.CreateNull  JSON
JSON.ElementMatching JSON,STRING,NUMBER JSON
JSON.ElementMatching JSON,STRING,STRING JSON
JSON.Empty JSON BOOLEAN
JSON.Equals JSON,JSON BOOLEAN
JSON.FromBool BOOLEAN JSON
JSON.FromNumber NUMBER JSON
JSON.FromNumberVector VECTOR<NUMBER> JSON
JSON.FromString STRING JSON
JSON.FromStringIgnoreErrors STRING JSON
JSON.FromStringVector VECTOR<STRING> JSON
JSON.Get JSON,STRING JSON
JSON.GetAsBool JSON,STRING BOOLEAN
JSON.GetAsNumber JSON,STRING NUMBER
JSON.GetAsString JSON,STRING STRING
JSON.GetAsStringVector JSON,STRING VECTOR<STRING>
JSON.HasMember JSON,STRING BOOLEAN
JSON.IsArray JSON BOOLEAN
JSON.IsBool JSON BOOLEAN
JSON.IsDouble JSON BOOLEAN
JSON.IsInt64 JSON BOOLEAN
JSON.IsNull JSON BOOLEAN
JSON.IsNumber JSON BOOLEAN
JSON.IsObject JSON BOOLEAN
JSON.IsString JSON BOOLEAN
JSON.IsValid STRING BOOLEAN
JSON.Keys JSON VECTOR<STRING>
JSON.Remove JSON,STRING JSON
JSON.Set JSON,STRING,BOOLEAN JSON
JSON.Set JSON,STRING,JSON JSON
JSON.Set JSON,STRING,MAP<STRING,MWG.InternalVariant> JSON
JSON.Set JSON,STRING,NUMBER JSON
JSON.Set JSON,STRING,NUMBER,STRING JSON
JSON.Set JSON,STRING,STRING JSON
JSON.Set JSON,STRING,VECTOR<STRING> JSON
JSON.Size JSON NUMBER
JSON.SubNode JSON,STRING JSON
JSON.ToFormattedString JSON,STRING STRING
JSON.ToStringVector JSON VECTOR<STRING>
JSON.UnionArrays JSON,JSON JSON
Length STRING NUMBER
Math.Abs NUMBER NUMBER
Math.Ceil NUMBER NUMBER
Math.Div NUMBER,NUMBER NUMBER
Math.Floor NUMBER NUMBER
Math.Max NUMBER,NUMBER NUMBER
Math.Min NUMBER,NUMBER NUMBER
Math.Modulus NUMBER,NUMBER NUMBER
Math.Pow NUMBER,NUMBER NUMBER
Math.Round NUMBER NUMBER
Math.Sgn NUMBER NUMBER
Math.Sqrt NUMBER NUMBER
MCP.Authenticate MCP.Setting,STRING BOOLEAN
MCP.GetSetting STRING MCP.Setting
MediaType.Ensured  VECTOR<MediaType>
MediaType.FindMatch VECTOR<MediaType>,STRING NUMBER
MediaType.FromExtension  VECTOR<MediaType>
MediaType.FromHeader  MediaType
MediaType.IsArchive  BOOLEAN
MediaType.IsAudio  BOOLEAN
MediaType.IsCompositeobject  BOOLEAN
MediaType.IsDatabase  BOOLEAN
MediaType.IsDocument  BOOLEAN
MediaType.IsExecutable  BOOLEAN
MediaType.IsImage  BOOLEAN
MediaType.IsMagicBytesMismatch  BOOLEAN
MediaType.IsText  BOOLEAN
MediaType.IsVideo  BOOLEAN
MediaType.NormalizedName STRING MediaType
MediaType.NotEnsured  VECTOR<MediaType>
MWG.Add MWG.InternalParameterList,BOOLEAN MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,JSON MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,MAP<STRING,MWG.InternalVariant> MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,MWG.InternalVariant MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,Net.IP MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,NUMBER MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,STRING MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,VECTOR<MWG.UrlCategory> MWG.InternalParameterList
MWG.Add MWG.InternalParameterList,VECTOR<STRING> MWG.InternalParameterList
MWG.Anonymize MWG.AnonymizationSetting,STRING STRING
MWG.ApplicationCategory  STRING
MWG.ApplicationCategoryID  MWG.ApplicationCategoryType
MWG.ApplicationHasHighRisk  BOOLEAN
MWG.ApplicationHasLowRisk  BOOLEAN
MWG.ApplicationHasMediumRisk  BOOLEAN
MWG.ApplicationHasUnverifiedRisc  BOOLEAN
MWG.ApplicationID  MWG.ApplicationType
MWG.ApplicationIsInServiceGroup MWG.ApplicationServiceGroupType BOOLEAN
MWG.ApplicationIsInServiceGroup STRING BOOLEAN
MWG.ApplicationRisk  NUMBER
MWG.ApplicationRiskType  STRING
MWG.ApplicationServiceGroup MWG.ApplicationServiceGroupType VECTOR<MWG.ApplicationType>
MWG.ApplicationServiceName  STRING
MWG.ApplicationSubCategory  STRING
MWG.ApplicationSubCategoryID  MWG.ApplicationSubCategoryType
MWG.AuthenticationCacheRemainingTime  NUMBER
MWG.AuthenticationFailed  BOOLEAN
MWG.AuthenticationFailureID  NUMBER
MWG.AuthenticationFailureMessage  STRING
MWG.AuthenticationGetRealm  STRING
MWG.AuthenticationIsLandingOnServer  BOOLEAN
MWG.AuthenticationIsServerRequest  BOOLEAN
MWG.AuthenticationMethod  STRING
MWG.AuthenticationRawCredentials  STRING
MWG.AuthenticationRawUsername  STRING
MWG.AuthenticationToken  STRING
MWG.AVMitreTags MWG.AntimalwareSetting VECTOR<STRING>
MWG.BlockHeaders  MWG.HeaderMap
MWG.BlockReason  STRING
MWG.BlockReasonId  NUMBER
MWG.Body MWG.RequestResponse STREAM
MWG.BodyAllMemberCount  NUMBER
MWG.BodyAllMemberNames  VECTOR<STRING>
MWG.BodyAsNumber NUMBER,NUMBER,BOOLEAN NUMBER
MWG.BodyAsString NUMBER,NUMBER STRING
MWG.BodyClassID  STRING
MWG.BodyData MWG.RequestResponse DATAREF
MWG.BodyEqualsPattern NUMBER,STRING BOOLEAN
MWG.BodyExtractedText  STRING
MWG.BodyFileName  STRING
MWG.BodyFullFileName  STRING
MWG.BodyHash  STRING
MWG.BodyHash STRING STRING
MWG.BodyHasMimeHeader STRING BOOLEAN
MWG.BodyHasMimeHeaderParameter STRING,STRING BOOLEAN
MWG.BodyInfected MWG.AntimalwareSetting BOOLEAN
MWG.BodyInfected MWG.InternalSetting BOOLEAN
MWG.BodyInfected MWG.IVXCloudSetting BOOLEAN
MWG.BodyInfected MWG.MATDSetting BOOLEAN
MWG.BodyIsAccessRestrictedObject  BOOLEAN
MWG.BodyIsCompleteWithTimeout NUMBER BOOLEAN
MWG.BodyIsCorruptedObject  BOOLEAN
MWG.BodyIsEncryptedObject  BOOLEAN
MWG.BodyIsModified  BOOLEAN
MWG.BodyIsMultipartObject  BOOLEAN
MWG.BodyIsSupportedByOpener  BOOLEAN
MWG.BodyMediaTypeFromHeader  MediaType
MWG.BodyMimeHeaderParameterValue STRING,STRING STRING
MWG.BodyMimeHeaderValue STRING STRING
MWG.BodyNestedArchiveLevel  NUMBER
MWG.BodyPositionOfPattern STRING,NUMBER,NUMBER NUMBER
MWG.BodyReputationIsBad MWG.InternalSetting BOOLEAN
MWG.BodyReputationIsBad MWG.UrlCategorizationSetting BOOLEAN
MWG.BodyReputationIsGood MWG.InternalSetting BOOLEAN
MWG.BodyReputationIsGood MWG.UrlCategorizationSetting BOOLEAN
MWG.BodyReputationIsKnown MWG.InternalSetting BOOLEAN
MWG.BodyReputationIsKnown MWG.UrlCategorizationSetting BOOLEAN
MWG.BodySize  NUMBER
MWG.BodyTextLanguage  STRING
MWG.BodyUncompressedSize  NUMBER
MWG.BodyWordCount STRING NUMBER
MWG.BytesRecvFromClient  NUMBER
MWG.BytesRecvFromServer  NUMBER
MWG.BytesSentToClient  NUMBER
MWG.BytesSentToServer  NUMBER
MWG.CacheListMatchInfo BOOLEAN,STRING BOOLEAN
MWG.CAListByName STRING MWG.CertificateAuthorityList
MWG.CAListByNameExists STRING BOOLEAN
MWG.ClientCertRequested  BOOLEAN
MWG.ClientEGressIP  Net.IP
MWG.ClientEGressPort  NUMBER
MWG.ClientIP  Net.IP
MWG.ClientLocation  STRING
MWG.ClientLocationDetected  BOOLEAN
MWG.ClientLocationID  STRING
MWG.ClientProcessExePath  STRING
MWG.ClientProcessName  STRING
MWG.ClientSystemInfo  JSON
MWG.CloudServiceID  MWG.ApplicationType
MWG.CloudServiceName  STRING
MWG.CommandCategories  VECTOR<STRING>
MWG.CommandName  STRING
MWG.ConnectionID  STRING
MWG.ConnectionProtocol  STRING
MWG.ConnectionProtocolIsIM  BOOLEAN
MWG.ConnectionTracingID  STRING
MWG.ConnectionVariablesGet STRING STRING
MWG.ConnectionVariablesHave STRING BOOLEAN
MWG.CreateCertificateAuthorityList  MWG.CertificateAuthorityList
MWG.CreateParams  MWG.InternalParameterList
MWG.CreateParams JSON MWG.InternalParameterList
MWG.CreateParams MAP<STRING,MWG.InternalVariant> MWG.InternalParameterList
MWG.CreateParams MAP<STRING,STRING> MWG.InternalParameterList
MWG.CreateParams MediaType MWG.InternalParameterList
MWG.CreateParams MWG.InternalVariant MWG.InternalParameterList
MWG.CreateParams Net.IP MWG.InternalParameterList
MWG.CreateParams NUMBER MWG.InternalParameterList
MWG.CreateParams STRING MWG.InternalParameterList
MWG.CreateParams VECTOR<MediaType> MWG.InternalParameterList
MWG.CreateParams VECTOR<MWG.UrlCategory> MWG.InternalParameterList
MWG.CreateParams VECTOR<Net.IP> MWG.InternalParameterList
MWG.CreateParams VECTOR<NUMBER> MWG.InternalParameterList
MWG.CreateParams VECTOR<STRING> MWG.InternalParameterList
MWG.CRLFString  STRING
MWG.CurrentRequestOrResponse  MWG.RequestResponse
MWG.CustomerIdentificationMethod  STRING
MWG.CycleName  STRING
MWG.CycleTopName  STRING
MWG.DataTricklingEnabled  BOOLEAN
MWG.DayOfMonthIsInRange STRING BOOLEAN
MWG.DayOfWeekIsInRange STRING BOOLEAN
MWG.DayOfYearIsInRange STRING BOOLEAN
MWG.DestinationIP  Net.IP
MWG.DiscardedHost  STRING
MWG.DLPClassificationMatchedClassifications MWG.DLPClassificationSetting VECTOR<STRING>
MWG.DLPClassificationMatchedClassifications MWG.DLPClassificationSetting,STRING VECTOR<STRING>
MWG.DLPClassificationMatchedClassifications MWG.InternalSetting VECTOR<STRING>
MWG.DLPClassificationMatchedTerms MWG.DLPClassificationSetting VECTOR<STRING>
MWG.DLPClassificationMatchedTerms MWG.DLPClassificationSetting,STRING VECTOR<STRING>
MWG.DLPClassificationMatchedTerms MWG.InternalSetting VECTOR<STRING>
MWG.DLPClassificationMatches MWG.DLPClassificationSetting BOOLEAN
MWG.DLPClassificationMatches MWG.DLPClassificationSetting,STRING BOOLEAN
MWG.DLPClassificationMatches MWG.InternalSetting BOOLEAN
MWG.DLPDictionaryMatchedTerms MWG.DLPDictionarySetting VECTOR<STRING>
MWG.DLPDictionaryMatchedTerms MWG.DLPDictionarySetting,STRING VECTOR<STRING>
MWG.DLPDictionaryMatchedTerms MWG.InternalSetting VECTOR<STRING>
MWG.DLPDictionaryMatches MWG.DLPDictionarySetting BOOLEAN
MWG.DLPDictionaryMatches MWG.DLPDictionarySetting,STRING BOOLEAN
MWG.DLPDictionaryMatches MWG.InternalSetting BOOLEAN
MWG.DNSLookupHost STRING VECTOR<Net.IP>
MWG.DNSLookupHostReverse Net.IP VECTOR<STRING>
MWG.Domain MWG.URL STRING
MWG.Domain STRING STRING
MWG.DomainSuffix MWG.URL STRING
MWG.DomainSuffix STRING STRING
MWG.EndUserMessageCollection  STRING
MWG.EndUserURL  STRING
MWG.EndUserURLGlobalResource  STRING
MWG.ExternalDataLastConfig  STRING
MWG.FileExtension MWG.URL STRING
MWG.FileName MWG.URL STRING
MWG.FirstSentFirstReceivedClient  NUMBER
MWG.FirstSentFirstReceivedServer  NUMBER
MWG.Get MWG.HeaderMap,STRING STRING
MWG.GetAll MWG.HeaderMap,STRING VECTOR<STRING>
MWG.GetAllCookies MWG.HeaderMap MAP<STRING,STRING>
MWG.GetAllMatching MWG.HeaderMap,STRING,RegExJSi VECTOR<STRING>
MWG.GetAnyMatching MWG.HeaderMap,STRING,RegExJSi STRING
MWG.GetBlockPage MWG.BlockSetting,STRING,STRING STRING
MWG.GetBooleanProperty STRING BOOLEAN
MWG.GetConnectionRunTime  NUMBER
MWG.GetCookie MWG.HeaderMap,STRING STRING
MWG.GetCustomer  STRING
MWG.GetCustomerResourceAsJSON STRING,STRING JSON
MWG.GetDLPClassifier  DLP.Classifier
MWG.GetEnduserMessageLanguage  STRING
MWG.GetErrorId  NUMBER
MWG.GetGDPRConfiguration  JSON
MWG.GetHTTPHeader MWG.HeaderMap HTTPHeader
MWG.GetHTTPOriginalHeaders MWG.HeaderMap STRING
MWG.GetIPSecDevice  STRING
MWG.GetLogStorageRegion  STRING
MWG.GetMapByName STRING MAP<STRING,STRING>
MWG.GetMessageTemplateName  STRING
MWG.GetMWGNHPAddress  STRING
MWG.GetNumberProperty STRING NUMBER
MWG.GetPOSTFormElement STRING STRING
MWG.GetPropertyValue STRING MWG.InternalVariant
MWG.GetPropertyValue STRING,MWG.InternalParameterList MWG.InternalVariant
MWG.GetPropertyValueWithConfig MWG.InternalSetting,STRING MWG.InternalVariant
MWG.GetPropertyValueWithConfig MWG.InternalSetting,STRING,MWG.InternalParameterList MWG.InternalVariant
MWG.GetSAMLConfiguration STRING MWG.SAMLConfiguration
MWG.GetServiceAssignmentFromTenant STRING,STRING JSON
MWG.GetSSLClientCertificateSerial  STRING
MWG.GetStringProperty STRING STRING
MWG.GetUserAzureGroups MWG.AzureDirLookupSetting,STRING VECTOR<STRING>
MWG.GlobOrRegExToRegEx STRING STRING
MWG.GMTTimeIsInRange STRING,STRING BOOLEAN
MWG.H2StreamID  NUMBER
MWG.HandleConnectToServer  NUMBER
MWG.HasHeader MWG.HeaderMap,STRING BOOLEAN
MWG.HasMatchingCertificate MWG.ClientContextRevProxySetting,STRING BOOLEAN
MWG.HasMatchingHeader MWG.HeaderMap,STRING,RegExJSi BOOLEAN
MWG.HasOpener  BOOLEAN
MWG.HasParameter MWG.URL,STRING BOOLEAN
MWG.Headers MWG.RequestResponse MWG.HeaderMap
MWG.Host MWG.URL STRING
MWG.HostAndCertificateListByName STRING VECTOR<MWG.HostAndCertificate>
MWG.HostAndCertificateListByNameExists STRING BOOLEAN
MWG.HostIsIP MWG.URL BOOLEAN
MWG.HostIsSubdomainOfAny MWG.URL,VECTOR<STRING> BOOLEAN
MWG.HostName  STRING
MWG.HTMLElementName  STRING
MWG.HTTPTunnelEnabled  BOOLEAN
MWG.IAMAuthErrorMessage  STRING
MWG.IAMAuthorized STRING STRING
MWG.ICAPClientReqModHeaders MWG.ICAPClientSetting MWG.HeaderMap
MWG.ICAPClientReqModSatisfaction MWG.ICAPClientSetting BOOLEAN
MWG.ICAPClientRespModEncapsulatedHTTPChanged MWG.ICAPClientSetting BOOLEAN
MWG.ICAPClientRespModHeaders MWG.ICAPClientSetting MWG.HeaderMap
MWG.ICAPUriString  STRING
MWG.InCustomerControlledPolicy  BOOLEAN
MWG.InternalOriginalURL  STRING
MWG.InTheCloud  BOOLEAN
MWG.IPAuthGetTenant MWG.IPRangeAuthentication,Net.IP STRING
MWG.IPListByID STRING VECTOR<Net.IP>
MWG.IPListByName STRING VECTOR<Net.IP>
MWG.IPListByNameExists STRING BOOLEAN
MWG.IPRangeListByID STRING VECTOR<Net.IPRange>
MWG.IPRangeListByName STRING VECTOR<Net.IPRange>
MWG.IPRangeListByNameExists STRING BOOLEAN
MWG.IsAgentlessPopupEnabled  BOOLEAN
MWG.IsAuthenticated  BOOLEAN
MWG.IsGRE  BOOLEAN
MWG.IsIPSec  BOOLEAN
MWG.IsServerCertSelfSigned  BOOLEAN
MWG.IsSmartMatchStringValid STRING BOOLEAN
MWG.IsSSLClientContextApplied  BOOLEAN
MWG.IsStream  BOOLEAN
MWG.IsTransparentTLS  BOOLEAN
MWG.IsUpload  BOOLEAN
MWG.KerberosProtectionLevel  NUMBER
MWG.Keys MWG.HeaderMap VECTOR<STRING>
MWG.LAST_USED_config  MWG.InternalSetting
MWG.LastRule  STRING
MWG.LastRuleSetPath  STRING
MWG.LastSentFirstReceivedServer  NUMBER
MWG.LastSentLastReceivedClient  NUMBER
MWG.LastSentLastReceivedServer  NUMBER
MWG.LFString  STRING
MWG.ListLastMatches  STRING
MWG.MalwareProbability MWG.AntimalwareSetting NUMBER
MWG.MalwareProbability MWG.InternalSetting NUMBER
MWG.MalwareProbability MWG.MATDSetting NUMBER
MWG.MapInList VECTOR<STRING>,VECTOR<STRING>,STRING STRING
MWG.MapMatchInList VECTOR<STRING>,VECTOR<STRING>,STRING STRING
MWG.MediaTypeListByName STRING VECTOR<MediaType>
MWG.MediaTypeListByNameExists STRING BOOLEAN
MWG.ModuloNumber NUMBER,NUMBER NUMBER
MWG.NumberListByName STRING VECTOR<NUMBER>
MWG.NumberListByNameExists STRING BOOLEAN
MWG.OriginalDestinationIP  Net.IP
MWG.OutboundIPFromPool NUMBER Net.IP
MWG.OutboundPort  NUMBER
MWG.Parameter MWG.URL,STRING STRING
MWG.Parameters MWG.URL VECTOR<STRING>
MWG.ParameterString MWG.URL STRING
MWG.Path MWG.URL STRING
MWG.PolicyExecutionDuration  NUMBER
MWG.PolicyExecutionError  STRING
MWG.Port MWG.URL NUMBER
MWG.ProgressPageEnabled  BOOLEAN
MWG.ProgressPageSent  BOOLEAN
MWG.Protocol MWG.URL STRING
MWG.ProtocolAndVersion MWG.RequestResponse STRING
MWG.ProtocolFailureDescription  STRING
MWG.ProtocolIsWebSocket  BOOLEAN
MWG.ProxyPort  NUMBER
MWG.RandomNumber NUMBER,NUMBER NUMBER
MWG.Raw MWG.URL STRING
MWG.RegexListByID STRING RegExJSi.List
MWG.RegexListByName STRING RegExJSi.List
MWG.RegexListByNameExists STRING BOOLEAN
MWG.Request  MWG.RequestResponse
MWG.RequestFirstLine  STRING
MWG.RequestID  STRING
MWG.ResolveHostViaDNS  NUMBER
MWG.Response  MWG.RequestResponse
MWG.SAMLAttributes  MAP<STRING,STRING>
MWG.SamlConfigByLocation  STRING
MWG.SAMLCreateAuthnRequest MWG.SamlAuthnRequestSetting,STRING STRING
MWG.SAMLError  STRING
MWG.SAMLGetProcessingOptions STRING,STRING JSON
MWG.SAMLGetRequestSetting STRING,STRING MWG.SamlAuthnRequestSetting
MWG.SAMLGetResponseSetting STRING,STRING MWG.SamlAuthnResponseSetting
MWG.SAMLGetTenantByMailDomain MWG.SAMLDomainAuthentication,STRING STRING
MWG.SAMLGetTenantByMailDomain STRING STRING
MWG.SAMLIDPSSOEndpoint  STRING
MWG.SAMLParseAuthnResponse MWG.SamlAuthnResponseSetting,STRING,STRING,STRING BOOLEAN
MWG.SAMLRelayState  STRING
MWG.ServerCertAlternativeCNs  VECTOR<STRING>
MWG.ServerCertCN  STRING
MWG.ServerCertCNHasWildCard  BOOLEAN
MWG.ServerCertDaysExpired  NUMBER
MWG.ServerCertSha1Digest  STRING
MWG.ServerCertSha256Digest  STRING
MWG.ServerCertSignatureMethod  STRING
MWG.ServerCertValidityDays  NUMBER
MWG.ServerChainComplete MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainContainsExpiredCA MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainContainsRevoked MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainContainsViolation MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainFirstKnownCAIsTrusted MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainFoundKnownCA MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainIssuerCNs MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList VECTOR<STRING>
MWG.ServerChainLength MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList NUMBER
MWG.ServerChainRevocationStatiKnown MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList BOOLEAN
MWG.ServerChainSignatureAlgorithms MWG.CertificateVerificationSetting,MWG.CertificateAuthorityList VECTOR<STRING>
MWG.ServerHostAndCert  MWG.HostAndCertificate
MWG.ServerKeyExChangeBits  NUMBER
MWG.ServerOnlyCert  MWG.HostAndCertificate
MWG.ServiceAndActivityContained VECTOR<MWG.ServiceCategoryAndActivityType> BOOLEAN
MWG.ServiceAndActivityContained VECTOR<MWG.ServiceGroupAndActivityType> BOOLEAN
MWG.ServiceAndActivityContained VECTOR<MWG.ServiceSubCategoryAndActivityType> BOOLEAN
MWG.ServiceIsContainedInServiceGroups VECTOR<MWG.ApplicationServiceGroupType> BOOLEAN
MWG.SmartMatch MWG.URL,MWG.SmartMatchList BOOLEAN
MWG.SmartMatch MWG.URL,STRING BOOLEAN
MWG.SmartMatch MWG.URL,VECTOR<STRING> BOOLEAN
MWG.SortJSONArray STRING STRING
MWG.SSLClientCipher  STRING
MWG.SSLClientCipherKeyExchangeBits  NUMBER
MWG.SSLClientProtocol  STRING
MWG.SSLServerCertificateChain  STRING
MWG.SSLServerCipher  STRING
MWG.SSLServerProtocol  STRING
MWG.StatusCode MWG.RequestResponse NUMBER
MWG.StreamProbability  NUMBER
MWG.StringListByID STRING VECTOR<STRING>
MWG.StringListByName STRING VECTOR<STRING>
MWG.StringListByNameExists STRING BOOLEAN
MWG.TIEFileReputation MWG.TIEFileReputationSetting NUMBER
MWG.TimeForExternals  NUMBER
MWG.TimeForTransaction  NUMBER
MWG.ToMWGSetting MWG.AntimalwareSetting MWG.InternalSetting
MWG.ToMWGSetting MWG.CloudStorageEncryptionSetting MWG.InternalSetting
MWG.ToMWGSetting MWG.CloudStorageEncryptionSupportSetting MWG.InternalSetting
MWG.ToMWGSetting MWG.MATDSetting MWG.InternalSetting
MWG.ToString MWG.URL STRING
MWG.TracingInformation  JSON
MWG.Url  MWG.URL
MWG.UrlCategories MWG.InternalSetting VECTOR<MWG.UrlCategory>
MWG.UrlCategories MWG.UrlCategorizationSetting VECTOR<MWG.UrlCategory>
MWG.UrlCategories MWG.UrlCategorizationSetting,STRING VECTOR<MWG.UrlCategory>
MWG.UrlCategorizationCloudLookupDone MWG.InternalSetting BOOLEAN
MWG.UrlCategorizationCloudLookupDone MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlCategorizedByCloundLookup MWG.InternalSetting BOOLEAN
MWG.UrlCategorizedByCloundLookup MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlCategorizedByDCC MWG.InternalSetting BOOLEAN
MWG.UrlCategorizedByDCC MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlCategorizedByForwardDNS MWG.InternalSetting BOOLEAN
MWG.UrlCategorizedByForwardDNS MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlCategorizedByReverseDNS MWG.InternalSetting BOOLEAN
MWG.UrlCategorizedByReverseDNS MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlGeolocation  STRING
MWG.UrlGeolocation MWG.InternalSetting STRING
MWG.UrlGeolocation MWG.UrlCategorizationSetting STRING
MWG.UrlGeolocation MWG.UrlCategorizationSetting,STRING STRING
MWG.UrlGeolocation STRING STRING
MWG.UrlHasHighRisk MWG.InternalSetting BOOLEAN
MWG.UrlHasHighRisk MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlHasMediumRisk MWG.InternalSetting BOOLEAN
MWG.UrlHasMediumRisk MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlHasMinimalRisk MWG.InternalSetting BOOLEAN
MWG.UrlHasMinimalRisk MWG.UrlCategorizationSetting BOOLEAN
MWG.UrlHasUnverifiedRisk MWG.InternalSetting BOOLEAN
MWG.UrlHasUnverifiedRisk MWG.UrlCategorizationSetting BOOLEAN
MWG.URLReputation MWG.InternalSetting NUMBER
MWG.URLReputation MWG.UrlCategorizationSetting NUMBER
MWG.URLReputation MWG.UrlCategorizationSetting,STRING NUMBER
MWG.URLReputationString MWG.InternalSetting STRING
MWG.URLReputationString MWG.UrlCategorizationSetting STRING
MWG.URLReputationString MWG.UrlCategorizationSetting,STRING STRING
MWG.UserDefinedInitDone  BOOLEAN
MWG.UserDefinedVar STRING MWG.InternalVariant
MWG.UserGroups  VECTOR<STRING>
MWG.Username  STRING
MWG.UUID  STRING
MWG.VirusNames MWG.AntimalwareSetting VECTOR<STRING>
MWG.VirusNames MWG.InternalSetting VECTOR<STRING>
MWG.VirusNames MWG.IVXCloudSetting VECTOR<STRING>
MWG.VirusNames MWG.MATDSetting VECTOR<STRING>
MWG.WebUrlCategoryListByName STRING VECTOR<MWG.UrlCategory>
MWG.WebUrlCategoryListByNameExists STRING BOOLEAN
MWG.X509CommonNamesToRegExList VECTOR<STRING> RegExJSi.List
MWG.X509CommonNameToRegEx STRING RegExJSi
Net.Begin Net.IPRange STRING
Net.End Net.IPRange STRING
Net.Get VECTOR<Net.IP>,NUMBER,NUMBER VECTOR<Net.IP>
Net.Get VECTOR<Net.IPRange>,NUMBER,NUMBER VECTOR<Net.IPRange>
Net.Insert VECTOR<Net.IP>,Net.IP,NUMBER VECTOR<Net.IP>
Net.Insert VECTOR<Net.IPRange>,Net.IPRange,NUMBER VECTOR<Net.IPRange>
Net.IsEqual Net.IP,Net.IP BOOLEAN
Net.IsInRange Net.IP,Net.IPRange BOOLEAN
Net.IsInRangeList Net.IP,VECTOR<Net.IPRange> BOOLEAN
Net.IsIPv4 Net.IP BOOLEAN
Net.IsIPv6 Net.IP BOOLEAN
Net.Overlaps Net.IPRange,Net.IPRange BOOLEAN
Net.ToIP STRING Net.IP
Net.ToIPAddress STRING Net.IP
Net.ToIPAddressRange STRING Net.IPRange
Net.ToIPList VECTOR<STRING> VECTOR<Net.IP>
Net.ToIPRange STRING Net.IPRange
Net.ToIPRange VECTOR<STRING> VECTOR<Net.IPRange>
Net.ToString Net.IP STRING
Net.ToString Net.IPRange STRING
Net.ToString VECTOR<Net.IP> STRING
Net.ToString VECTOR<Net.IPRange> STRING
Overlaps RegExJSi.List,RegExJSi.List BOOLEAN
Overlaps VECTOR<MediaType>,VECTOR<MediaType> BOOLEAN
Overlaps VECTOR<MWG.HostAndCertificate>,VECTOR<MWG.HostAndCertificate> BOOLEAN
Overlaps VECTOR<MWG.UrlCategory>,VECTOR<MWG.UrlCategory> BOOLEAN
Overlaps VECTOR<Net.IP>,VECTOR<Net.IP> BOOLEAN
Overlaps VECTOR<Net.IPRange>,VECTOR<Net.IPRange> BOOLEAN
Overlaps VECTOR<NUMBER>,VECTOR<NUMBER> BOOLEAN
Overlaps VECTOR<STRING>,VECTOR<STRING> BOOLEAN
OverlapsCaseInsensitive VECTOR<STRING>,VECTOR<STRING> BOOLEAN
RBI.GetIsolateAllSeatInfo  JSON
RBI.GetRequestID  STRING
RBI.GetSessionID  STRING
RBI.GetTabID  STRING
RBI.HasUserIsolateAllSeat  BOOLEAN
RBI.InSessionCreation  BOOLEAN
RBI.IsFullIsolationSession  BOOLEAN
RBI.IsInIsolation  BOOLEAN
RBI.IsRiskyWebSession  BOOLEAN
RBI.LicensedFullIsolationSeats  NUMBER
RBI.MustBeIsolated  BOOLEAN
RBI.UrlIsRisky  BOOLEAN
RegExJSi.Append RegExJSi.List,RegExJSi RegExJSi.List
RegExJSi.Append RegExJSi.List,STRING RegExJSi.List
RegExJSi.FindAll RegExJSi,STRING VECTOR<STRING>
RegExJSi.GlobToRegExJSi STRING,BOOLEAN RegExJSi
RegExJSi.Matches RegExJSi,STRING BOOLEAN
RegExJSi.Matches RegExJSi.List,STRING BOOLEAN
RegExJSi.Matches STRING,STRING BOOLEAN
RegExJSi.ReplaceAllMatches RegExJSi,STRING,STRING STRING
RegExJSi.ReplaceAllMatches STRING,STRING,STRING STRING
RegExJSi.ReplaceFirstMatch RegExJSi,STRING,STRING STRING
RegExJSi.ReplaceFirstMatch STRING,STRING,STRING STRING
RegExJSi.Search RegExJSi,STRING BOOLEAN
RegExJSi.SearchAllMatches RegExJSi,STRING VECTOR<STRING>
RegExJSi.ToString RegExJSi STRING
RegExJSi.WildcardMatch RegExJSi,STRING VECTOR<STRING>
RegExJSiList.ToString RegExJSi.List,STRING STRING
RegExJSiListPtr.ToString RegExJSi.List,STRING STRING
Remove MAP<STRING,STRING>,STRING MAP<STRING,STRING>
Remove RegExJSi.List,NUMBER RegExJSi.List
Remove RegExJSi.List,NUMBER,NUMBER RegExJSi.List
Remove RegExJSi.List,RegExJSi.List RegExJSi.List
Remove VECTOR<MediaType>,NUMBER,NUMBER VECTOR<MediaType>
Remove VECTOR<MediaType>,VECTOR<MediaType> VECTOR<MediaType>
Remove VECTOR<MWG.ApplicationCategoryType>,NUMBER,NUMBER VECTOR<MWG.ApplicationCategoryType>
Remove VECTOR<MWG.ApplicationCategoryType>,VECTOR<MWG.ApplicationCategoryType> VECTOR<MWG.ApplicationCategoryType>
Remove VECTOR<MWG.ApplicationType>,NUMBER,NUMBER VECTOR<MWG.ApplicationType>
Remove VECTOR<MWG.ApplicationType>,VECTOR<MWG.ApplicationType> VECTOR<MWG.ApplicationType>
Remove VECTOR<MWG.HostAndCertificate>,NUMBER,NUMBER VECTOR<MWG.HostAndCertificate>
Remove VECTOR<MWG.HostAndCertificate>,VECTOR<MWG.HostAndCertificate> VECTOR<MWG.HostAndCertificate>
Remove VECTOR<MWG.UrlCategory>,NUMBER,NUMBER VECTOR<MWG.UrlCategory>
Remove VECTOR<MWG.UrlCategory>,VECTOR<MWG.UrlCategory> VECTOR<MWG.UrlCategory>
Remove VECTOR<Net.IP>,NUMBER,NUMBER VECTOR<Net.IP>
Remove VECTOR<Net.IP>,VECTOR<Net.IP> VECTOR<Net.IP>
Remove VECTOR<Net.IPRange>,NUMBER,NUMBER VECTOR<Net.IPRange>
Remove VECTOR<Net.IPRange>,VECTOR<Net.IPRange> VECTOR<Net.IPRange>
Remove VECTOR<NUMBER>,NUMBER,NUMBER VECTOR<NUMBER>
Remove VECTOR<NUMBER>,VECTOR<NUMBER> VECTOR<NUMBER>
Remove VECTOR<STRING>,NUMBER,NUMBER VECTOR<STRING>
Remove VECTOR<STRING>,VECTOR<STRING> VECTOR<STRING>
Replace STRING,NUMBER,NUMBER,STRING STRING
Replace STRING,NUMBER,STRING STRING
ReplaceAll STRING,STRING,STRING STRING
ReplaceFirst STRING,STRING,STRING STRING
ReplaceIfEmpty MWG.InternalVariant,STRING STRING
ReplaceIfEmpty STRING,STRING STRING
ReplaceIfEquals MWG.InternalVariant,STRING,STRING STRING
ReplaceIfEquals STRING,STRING,STRING STRING
Reverse RegExJSi.List RegExJSi.List
Reverse VECTOR<MediaType> VECTOR<MediaType>
Reverse VECTOR<MWG.ApplicationCategoryType> VECTOR<MWG.ApplicationCategoryType>
Reverse VECTOR<MWG.ApplicationType> VECTOR<MWG.ApplicationType>
Reverse VECTOR<MWG.HostAndCertificate> VECTOR<MWG.HostAndCertificate>
Reverse VECTOR<MWG.UrlCategory> VECTOR<MWG.UrlCategory>
Reverse VECTOR<Net.IP> VECTOR<Net.IP>
Reverse VECTOR<Net.IPRange> VECTOR<Net.IPRange>
Reverse VECTOR<NUMBER> VECTOR<NUMBER>
Reverse VECTOR<STRING> VECTOR<STRING>
ReverseFind STRING,NUMBER,STRING NUMBER
ReverseFind STRING,STRING NUMBER
RoutineName  STRING
Set MAP<STRING,STRING>,STRING,STRING MAP<STRING,STRING>
Set RegExJSi.List,NUMBER,RegExJSi RegExJSi.List
SetSorted RegExJSi.List,BOOLEAN RegExJSi.List
Size MAP<STRING,STRING> NUMBER
Size MWG.CertificateAuthorityList NUMBER
Size RegExJSi.List NUMBER
Slice STRING,NUMBER STRING
Slice STRING,NUMBER,NUMBER STRING
Split STRING,STRING VECTOR<STRING>
Split STRING,STRING,BOOLEAN VECTOR<STRING>
Split STRING,STRING,STRING VECTOR<STRING>
StartsWith STRING,STRING BOOLEAN
StartsWithCaseInsensitive STRING,STRING BOOLEAN
StopWatch.GetMS STRING NUMBER
StopWatch.GetUS STRING NUMBER
SubstringBetween STRING,STRING,STRING STRING
TextLanguage STRING STRING
ToBoolean MWG.InternalVariant BOOLEAN
ToBoolVector MWG.InternalVariant VECTOR<BOOLEAN>
ToDataRef STRING DATAREF
ToDLPClassification STRING DLP.Classification
ToHostAndCertificate MWG.InternalVariant MWG.HostAndCertificate
ToIDString MWG.UrlCategory STRING
ToIPAddress MWG.InternalVariant Net.IP
ToIPRange MWG.InternalVariant Net.IPRange
ToIPRangeVector MWG.InternalVariant VECTOR<Net.IPRange>
ToIPVector MWG.InternalVariant VECTOR<Net.IP>
ToJSON MWG.InternalVariant JSON
ToLower STRING STRING
ToMap MWG.InternalVariant MAP<STRING,MWG.InternalVariant>
ToMediaType MWG.InternalVariant MediaType
ToMediaType STRING MediaType
ToMediaTypeVector MWG.InternalVariant VECTOR<MediaType>
ToNumber MWG.InternalVariant NUMBER
ToNumber STRING NUMBER
ToNumberVector MWG.InternalVariant VECTOR<NUMBER>
ToRegExJSi MWG.InternalVariant RegExJSi
ToRegExJSi STRING RegExJSi
ToRegExJSiList MWG.InternalVariant RegExJSi.List
ToRegExJSiList VECTOR<STRING> RegExJSi.List
ToShortString VECTOR<MWG.UrlCategory> STRING
ToString BOOLEAN STRING
ToString DATAREF STRING
ToString JSON STRING
ToString MAP<STRING,STRING> STRING
ToString MediaType STRING
ToString MWG.ApplicationCategoryType STRING
ToString MWG.ApplicationSubCategoryType STRING
ToString MWG.ApplicationType STRING
ToString MWG.InternalVariant STRING
ToString MWG.UrlCategory STRING
ToString Net.IP STRING
ToString Net.IPRange STRING
ToString NUMBER STRING
ToString NUMBER,NUMBER STRING
ToString VECTOR<MediaType> STRING
ToString VECTOR<MediaType>,STRING STRING
ToString VECTOR<MWG.UrlCategory> STRING
ToString VECTOR<Net.IP> STRING
ToString VECTOR<Net.IP>,STRING STRING
ToString VECTOR<Net.IPRange>,STRING STRING
ToString VECTOR<NUMBER>,STRING STRING
ToString VECTOR<STRING> STRING
ToString VECTOR<STRING>,STRING STRING
ToString YouTubeVideoCategory STRING
ToStringToStringMap MWG.InternalVariant MAP<STRING,STRING>
ToStringVector MWG.InternalVariant VECTOR<STRING>
ToUpper STRING STRING
ToVolumeString NUMBER STRING
ToWebUrlCategory MWG.InternalVariant MWG.UrlCategory
ToWebUrlCategory NUMBER MWG.UrlCategory
ToWebUrlCategoryList MWG.InternalVariant VECTOR<MWG.UrlCategory>
ToWebUrlCategoryList VECTOR<NUMBER> VECTOR<MWG.UrlCategory>
ToYouTubeVideoCategory STRING YouTubeVideoCategory
Trigger  STRING
Trim STRING STRING
Trim STRING,STRING STRING
TrimLeft STRING STRING
TrimLeft STRING,STRING STRING
TrimRight STRING STRING
TrimRight STRING,STRING STRING
UCE.AppGroups UCE.PrivateApp VECTOR<STRING>
UCE.ContainsProfile VECTOR<UCE.DeviceProfile>,STRING BOOLEAN
UCE.CustomEgressAvailable STRING BOOLEAN
UCE.DoubleEncrypt UCE.PrivateApp BOOLEAN
UCE.GetBrowserAccess UCE.PrivateApp BOOLEAN
UCE.GetCertConfig UCE.PrivateApp STRING
UCE.GetClientDeviceProfiles  VECTOR<UCE.DeviceProfile>
UCE.GetOutboundConnectionInfo STRING JSON
UCE.GetPrivateApp  UCE.PrivateApp
UCE.GetProtocol UCE.PrivateApp STRING
UCE.GetTagID  NUMBER
UCE.ID UCE.PrivateApp STRING
UCE.IngressCountry  STRING
UCE.IsCoachingSessionActive STRING BOOLEAN
UCE.IsMarkedForRBI UCE.PrivateApp BOOLEAN
UCE.IsPrivateApp UCE.PrivateApp BOOLEAN
UCE.IsSticky UCE.PrivateApp BOOLEAN
UCE.LicensedSeats  NUMBER
UCE.Name UCE.PrivateApp STRING
UCE.UsedConnector UCE.PrivateApp STRING
Utils.IsInPreRun  BOOLEAN
VectorUtils.EqualsIgnoreOrder VECTOR<MediaType>,VECTOR<MediaType> BOOLEAN
VectorUtils.EqualsIgnoreOrder VECTOR<MWG.UrlCategory>,VECTOR<MWG.UrlCategory> BOOLEAN
VectorUtils.EqualsIgnoreOrder VECTOR<Net.IP>,VECTOR<Net.IP> BOOLEAN
AgentlessAddBlockPage MWG.BlockSetting,STRING,STRING,BOOLEAN VOID
DLP.Add DLP.IncidentCollector,NUMBER VOID
DLP.Add DLP.IncidentCollector,NUMBER,STRING VOID
DLP.CreateIncident DLP.Classifier,DLP.IncidentCollector,STRING VOID
DLP.SaveEvidence DLP.Classifier,BOOLEAN VOID
DLP.SaveEvidenceEx DLP.Classifier,BOOLEAN,BOOLEAN VOID
DLP.SetBody DLP.Classifier,DATAREF VOID
DLP.SetBypassList DLP.Classifier,VECTOR<STRING> VOID
DLP.SetEvidenceTimeOut DLP.Classifier,NUMBER VOID
DLP.SetScanTimeOut DLP.Classifier,NUMBER VOID
DLP.StartRule DLP.IncidentCollector,STRING VOID
Error.Throw NUMBER,STRING,STRING VOID
InjectScript STRING,JSON VOID
LogExecutionError STRING VOID
MediaType.FixContentType  VOID
MWG.Add MWG.HeaderMap,STRING,STRING VOID
MWG.Add MWG.HeaderMap,STRING,VECTOR<STRING> VOID
MWG.Allow STRING VOID
MWG.AntimalwareEnableStreamScanner  VOID
MWG.AntimalwareEnableStreamScanner MWG.AntimalwareSetting VOID
MWG.AuthenticationAddMethod STRING,STRING,BOOLEAN VOID
MWG.AuthenticationClearMethodList  VOID
MWG.AuthenticationClearNTLMCache  VOID
MWG.AuthenticationSetMethod STRING VOID
MWG.AuthenticationSetRealm STRING VOID
MWG.AuthenticationSetToken STRING VOID
MWG.Block MWG.BlockSetting,STRING,STRING VOID
MWG.Block STRING VOID
MWG.BodyInsert NUMBER,STRING VOID
MWG.BodyRemove NUMBER,NUMBER VOID
MWG.BodyReplace NUMBER,NUMBER,STRING VOID
MWG.ConnectionVariablesAdd STRING,STRING VOID
MWG.ConnectionVariablesRemove STRING VOID
MWG.DropUnsupportedContentEncodings  VOID
MWG.Enable MWG.InternalSetting,STRING VOID
MWG.Enable STRING VOID
MWG.EnableAgentlessPopup BOOLEAN VOID
MWG.EnableCertificateVerification MWG.EnableCertificateVerificationSetting VOID
MWG.EnableContentInspection MWG.EnableContentInspectionSetting VOID
MWG.EnableDataTrickling MWG.DataTricklingSetting VOID
MWG.EnableFTPUploadProgressIndication  VOID
MWG.EnableHTMLOpener MWG.HTMLOpenerSetting VOID
MWG.EnableHTTPTunnel  VOID
MWG.EnableOpener MWG.CompositeOpenerSetting VOID
MWG.EnablePreserveServerCert MWG.ReplicateServerCertSetting VOID
MWG.EnableProgressPage MWG.ProgressPageSetting VOID
MWG.EnableSafeSearchEnforcer MWG.SafeSearchEnforcerSetting VOID
MWG.EnableWebSocketSupport  VOID
MWG.ExecuteEvent MWG.InternalSetting,STRING VOID
MWG.ExecuteEvent MWG.InternalSetting,STRING,MWG.InternalParameterList VOID
MWG.ExecuteEvent STRING VOID
MWG.ExecuteEvent STRING,MWG.InternalParameterList VOID
MWG.Exit STRING VOID
MWG.GenerateResponse NUMBER,STRING VOID
MWG.GenerateResponse STRING VOID
MWG.ICAPClientAddRequestHeader MWG.ICAPClientSetting,STRING,STRING VOID
MWG.ICAPClientAddRequestURIParameter MWG.ICAPClientSetting,STRING VOID
MWG.LoggingSetStorageRegion MWG.LogStorageRegionSetting VOID
MWG.ProxyControl MWG.ProxyControlSetting VOID
MWG.Redirect STRING,STRING,STRING,STRING VOID
MWG.Redirect STRING,STRING,STRING,STRING,STRING VOID
MWG.Redirect STRING,STRING,STRING,STRING,STRING,STRING VOID
MWG.Remove MWG.HeaderMap,STRING VOID
MWG.RemoveAll MWG.HeaderMap VOID
MWG.RemoveAllMatching MWG.HeaderMap,RegExJSi VOID
MWG.RemoveAllMatching MWG.HeaderMap,STRING,RegExJSi VOID
MWG.RemoveAllStartWith MWG.HeaderMap,STRING VOID
MWG.RemoveBody  VOID
MWG.SAMLSetRelayState STRING VOID
MWG.Set MWG.URL,STRING VOID
MWG.SetApplicationActivity STRING VOID
MWG.SetBody MWG.RequestResponse,DATAREF VOID
MWG.SetClientIP Net.IP VOID
MWG.SetCommandName STRING VOID
MWG.SetEnduserMessageLanguage STRING VOID
MWG.SetErrorHandler STRING VOID
MWG.SetHost MWG.URL,STRING VOID
MWG.SetHTTPStatusCode NUMBER VOID
MWG.SetInternalGTISettings MWG.UrlCategorizationSetting VOID
MWG.SetNextHopAddresses JSON,BOOLEAN VOID
MWG.SetNextHopProxy MWG.NextHopProxySetting VOID
MWG.SetOriginalInternalUrl STRING VOID
MWG.SetParameter MWG.URL,STRING,STRING VOID
MWG.SetPropertyLongValue STRING,NUMBER VOID
MWG.SetPropertyValue STRING,BOOLEAN VOID
MWG.SetPropertyValue STRING,Net.IP VOID
MWG.SetPropertyValue STRING,NUMBER VOID
MWG.SetPropertyValue STRING,STRING VOID
MWG.SetPropertyValue STRING,VECTOR<STRING> VOID
MWG.SetRaw MWG.URL,STRING VOID
MWG.SetSSLClientContextFwdProxy MWG.ClientContextFwdProxySetting VOID
MWG.SetSSLClientContextRevProxy MWG.ClientContextRevProxySetting VOID
MWG.SetSSLHandlingAsWebServer BOOLEAN VOID
MWG.SetUserDefinedInitDone  VOID
MWG.SetUserDefinedVar STRING,BOOLEAN VOID
MWG.SetUserDefinedVar STRING,JSON VOID
MWG.SetUserDefinedVar STRING,MAP<STRING,MWG.InternalVariant> VOID
MWG.SetUserDefinedVar STRING,MAP<STRING,STRING> VOID
MWG.SetUserDefinedVar STRING,MediaType VOID
MWG.SetUserDefinedVar STRING,MWG.UrlCategory VOID
MWG.SetUserDefinedVar STRING,Net.IP VOID
MWG.SetUserDefinedVar STRING,Net.IPRange VOID
MWG.SetUserDefinedVar STRING,NUMBER VOID
MWG.SetUserDefinedVar STRING,RegExJSi VOID
MWG.SetUserDefinedVar STRING,RegExJSi.List VOID
MWG.SetUserDefinedVar STRING,STRING VOID
MWG.SetUserDefinedVar STRING,VECTOR<MediaType> VOID
MWG.SetUserDefinedVar STRING,VECTOR<MWG.UrlCategory> VOID
MWG.SetUserDefinedVar STRING,VECTOR<Net.IP> VOID
MWG.SetUserDefinedVar STRING,VECTOR<Net.IPRange> VOID
MWG.SetUserDefinedVar STRING,VECTOR<NUMBER> VOID
MWG.SetUserDefinedVar STRING,VECTOR<STRING> VOID
MWG.SetUserGroups VECTOR<STRING> VOID
MWG.SetUserName STRING VOID
MWG.StoreListMatchInfo STRING VOID
RBI.ApplyClipboardPolicy BOOLEAN,RBI.ClipboardControlList VOID
RBI.ApplyClipboardPolicy STRING VOID
RBI.ApplyFullIsolationSettings BOOLEAN,BOOLEAN,BOOLEAN,BOOLEAN,NUMBER,NUMBER VOID
RBI.ApplyRiskyWebSettings BOOLEAN,BOOLEAN,BOOLEAN,BOOLEAN,BOOLEAN,BOOLEAN,BOOLEAN,BOOLEAN VOID
RBI.PermitDownloadToLocalBrowser  VOID
RBI.SetBlockPasswordManager BOOLEAN VOID
RBI.SetBlockPrinting BOOLEAN VOID
RBI.SetClipboardPolicyBlock RBI.ClipboardControlList VOID
RBI.SetClipboardPolicyPermit RBI.ClipboardControlList VOID
RBI.SetDownloadFileControlBlock UCE.FileTransferControlList VOID
RBI.SetDownloadFileControlPermit UCE.FileTransferControlList VOID
RBI.SetIsolatationIndicatorColor STRING VOID
RBI.SetIsolationIndicatorWidth NUMBER VOID
RBI.SetPopupTitle STRING VOID
RBI.SetShowBorder BOOLEAN VOID
RBI.SetShowDialog BOOLEAN VOID
RBI.SetShowLogo BOOLEAN VOID
RBI.SetShowSessionLoadingScreen BOOLEAN VOID
RBI.SetSiteReadOnly  VOID
RBI.SetStayIsolatedList VECTOR<STRING> VOID
RBI.SetUploadFileControlBlock UCE.FileTransferControlList VOID
RBI.SetUploadFileControlPermit UCE.FileTransferControlList VOID
RBI.SetWatermarking BOOLEAN VOID
RegExJSi.Add RegExJSi.List,RegExJSi VOID
RegExJSi.Add RegExJSi.List,STRING VOID
StopWatch.Reset STRING VOID
StopWatch.Start STRING VOID
StopWatch.Stop STRING VOID
UCE.ApplyCustomEgress STRING VOID
UCE.ApplyTagID NUMBER VOID
UCE.EnforceCustomEgressIP STRING VOID
UCE.EnforceCustomEgressIP STRING,MWG.BlockSetting VOID
UCE.MarkForRBI UCE.PrivateApp VOID
UCE.StartCoachingSession STRING,NUMBER VOID`
